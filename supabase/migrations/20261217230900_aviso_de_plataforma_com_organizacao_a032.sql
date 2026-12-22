-- A-032: aviso de disjuntor, de particionamento e de regressao de scrape
-- chegam ao admin.
--
-- Causa: `public.notifications.organization_id` e NOT NULL e tem como padrao
-- `default_org_for_current_user()`, que depende de `auth.uid()`. As tres rotinas
-- inseriam sem essa coluna; rodando no cron (sem usuario) o padrao saia NULL, o
-- INSERT violava o NOT NULL e a rotina inteira abortava — nenhum admin era
-- avisado e nada ficava registrado.
--
-- Correcao: cada aviso passa a gravar a organizacao do destinatario.
-- `organizacao_para_aviso()` resolve a organizacao ativa do admin de plataforma
-- (vinculo nao removido e nao desligado, conforme a A-015); quem nao tem
-- vinculo ativo e pulado em vez de derrubar o lote.

-- --- organizacao usada para endereçar o aviso ---
CREATE OR REPLACE FUNCTION public.organizacao_para_aviso(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $$
  SELECT m.organization_id
    FROM public.organization_members m
   WHERE m.user_id = _user_id
     AND m.deleted_at IS NULL
     AND m.scim_active
   ORDER BY m.created_at, m.organization_id
   LIMIT 1;
$$;

COMMENT ON FUNCTION public.organizacao_para_aviso(uuid) IS
  'A-032: organizacao ativa mais antiga do usuario, usada para endereçar aviso de rotina de plataforma (notifications.organization_id e NOT NULL).';

REVOKE ALL ON FUNCTION public.organizacao_para_aviso(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.organizacao_para_aviso(uuid) TO service_role;

-- --- evaluate_circuit_breaker_alerts ---
CREATE OR REPLACE FUNCTION public.evaluate_circuit_breaker_alerts()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_enabled       boolean;
  v_alert_open    boolean;
  v_fc_threshold  integer;
  v_cooldown      integer;
  v_breaker       record;
  v_last_alert    timestamptz;
  v_reason        text;
  v_admin         record;
  v_alerts        integer := 0;
  v_notified      integer;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  SELECT enabled, alert_on_open, failure_count_threshold, cooldown_minutes
    INTO v_enabled, v_alert_open, v_fc_threshold, v_cooldown
  FROM public.circuit_breaker_alert_settings
  WHERE id = true;

  IF NOT COALESCE(v_enabled, true) THEN
    RETURN 0;
  END IF;

  v_alert_open   := COALESCE(v_alert_open, true);
  v_fc_threshold := COALESCE(v_fc_threshold, 3);
  v_cooldown     := COALESCE(v_cooldown, 30);

  FOR v_breaker IN
    SELECT service_name, state, COALESCE(failure_count, 0) AS failure_count
    FROM public.circuit_breakers
  LOOP
    v_reason := NULL;

    IF v_alert_open AND v_breaker.state IN ('open', 'half-open') THEN
      v_reason := CASE v_breaker.state
        WHEN 'open' THEN 'opened'
        ELSE 'half-open'
      END;
    ELSIF v_breaker.failure_count >= v_fc_threshold THEN
      v_reason := 'threshold';
    END IF;

    IF v_reason IS NULL THEN CONTINUE; END IF;

    -- Cooldown por serviço
    SELECT max(triggered_at) INTO v_last_alert
    FROM public.circuit_breaker_alert_history
    WHERE service_name = v_breaker.service_name;

    IF v_last_alert IS NOT NULL
       AND v_last_alert > now() - make_interval(mins => v_cooldown) THEN
      CONTINUE;
    END IF;

    v_notified := 0;
    FOR v_admin IN
      SELECT ur.user_id,
             public.organizacao_para_aviso(ur.user_id) AS organization_id
      FROM public.user_roles ur
      WHERE ur.role = 'admin'
    LOOP
      -- A-032: `notifications.organization_id` e NOT NULL e o padrao
      -- `default_org_for_current_user()` devolve NULL no cron (sem usuario),
      -- entao o INSERT derrubava a rotina inteira e o aviso nunca chegava.
      CONTINUE WHEN v_admin.organization_id IS NULL;
      INSERT INTO public.notifications (type, title, message, metadata, user_id, organization_id)
      VALUES (
        'system',
        'Disjuntor: ' || v_breaker.service_name,
        CASE v_reason
          WHEN 'opened'    THEN 'O disjuntor do serviço ' || v_breaker.service_name || ' foi ABERTO após ' || v_breaker.failure_count || ' falhas consecutivas.'
          WHEN 'half-open' THEN 'O disjuntor do serviço ' || v_breaker.service_name || ' está em MEIO-ABERTO (sonda de recuperação em curso).'
          ELSE                  'O serviço ' || v_breaker.service_name || ' acumulou ' || v_breaker.failure_count || ' falhas (limiar: ' || v_fc_threshold || ').'
        END,
        jsonb_build_object(
          'service_name', v_breaker.service_name,
          'state', v_breaker.state,
          'failure_count', v_breaker.failure_count,
          'reason', v_reason
        ),
        v_admin.user_id,
        v_admin.organization_id
      );
      v_notified := v_notified + 1;
    END LOOP;

    INSERT INTO public.circuit_breaker_alert_history
      (service_name, state, failure_count, reason, admins_notified)
    VALUES
      (v_breaker.service_name, v_breaker.state, v_breaker.failure_count, v_reason, v_notified);

    v_alerts := v_alerts + 1;
  END LOOP;

  RETURN v_alerts;
END;
$function$;

-- --- evaluate_partition_policies ---
CREATE OR REPLACE FUNCTION public.evaluate_partition_policies()
 RETURNS TABLE(table_name text, live_rows bigint, total_bytes bigint, breached boolean, advisory_created boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_pol public.partition_policies; v_rows bigint; v_bytes bigint;
  v_breach boolean; v_recent timestamptz; v_created boolean; v_reco text; v_admin uuid;
BEGIN
  -- Camada 2 da 20261206120000: guard centralizado no lugar do padrao fragil.
  PERFORM public.assert_service_or_admin();
  FOR v_pol IN SELECT * FROM public.partition_policies WHERE enabled = true LOOP
    IF to_regclass('public.' || v_pol.table_name) IS NULL THEN CONTINUE; END IF;
    SELECT COALESCE(s.n_live_tup, 0) INTO v_rows FROM pg_stat_user_tables s WHERE s.schemaname = 'public' AND s.relname = v_pol.table_name;
    v_rows := COALESCE(v_rows, 0); v_bytes := pg_total_relation_size(('public.' || v_pol.table_name)::regclass);
    v_breach := (v_rows >= v_pol.threshold_rows) OR (v_bytes >= v_pol.threshold_bytes); v_created := false;
    IF v_breach THEN
      SELECT max(a.created_at) INTO v_recent FROM public.partition_advisories a WHERE a.table_name = v_pol.table_name;
      IF v_recent IS NULL OR v_recent < now() - make_interval(hours => v_pol.cooldown_hours) THEN
        INSERT INTO public.partition_advisories (policy_id, table_name, live_rows, total_bytes, threshold_rows, threshold_bytes, breached_rows, breached_bytes, recommendation)
        VALUES (v_pol.id, v_pol.table_name, v_rows, v_bytes, v_pol.threshold_rows, v_pol.threshold_bytes, v_rows >= v_pol.threshold_rows, v_bytes >= v_pol.threshold_bytes, format('Tabela "%s" atingiu %s linhas.', v_pol.table_name, v_rows));
        -- A-032: sem organization_id o INSERT quebra no cron (NOT NULL + default
        -- que depende de usuario logado) e o aviso de particionamento some.
        FOR v_admin IN
          SELECT ur.user_id, public.organizacao_para_aviso(ur.user_id) AS organization_id
          FROM public.user_roles ur WHERE ur.role = 'admin'
        LOOP
          CONTINUE WHEN v_admin.organization_id IS NULL;
          INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata)
          VALUES (v_admin.user_id, v_admin.organization_id, 'system', 'Particionamento recomendado', format('Tabela "%s" ultrapassou o limite.', v_pol.table_name), jsonb_build_object('table', v_pol.table_name, 'live_rows', v_rows, 'total_bytes', v_bytes));
        END LOOP;
        v_created := true;
      END IF;
    END IF;
    table_name := v_pol.table_name; live_rows := v_rows; total_bytes := v_bytes; breached := v_breach; advisory_created := v_created; RETURN NEXT;
  END LOOP;
END;
$function$;

-- --- fn_web_scrape_regression_check ---
CREATE OR REPLACE FUNCTION public.fn_web_scrape_regression_check(_threshold numeric DEFAULT 0.05)
 RETURNS TABLE(organization_id uuid, success_24h numeric, success_7d numeric, delta numeric, alerted boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  r record;
  admin_row record;
BEGIN
  -- A-011/A-014: lia a taxa de sucesso de TODAS as empresas e ainda disparava
  -- notificacao para os admins delas. E rotina de cron, nao de usuario.
  PERFORM public.assert_service_or_platform_admin();

  FOR r IN
    WITH win24 AS (
      SELECT q.organization_id,
             count(*) FILTER (WHERE status = 'succeeded')::numeric AS s,
             count(*) FILTER (WHERE status IN ('succeeded','failed','dead'))::numeric AS t
      FROM public.web_scrape_queue q
      WHERE q.updated_at >= now() - interval '24 hours'
      GROUP BY q.organization_id
      HAVING count(*) FILTER (WHERE status IN ('succeeded','failed','dead')) >= 20
    ),
    win7d AS (
      SELECT q.organization_id,
             count(*) FILTER (WHERE status = 'succeeded')::numeric AS s,
             count(*) FILTER (WHERE status IN ('succeeded','failed','dead'))::numeric AS t
      FROM public.web_scrape_queue q
      WHERE q.updated_at >= now() - interval '8 days' AND q.updated_at < now() - interval '24 hours'
      GROUP BY q.organization_id
      HAVING count(*) FILTER (WHERE status IN ('succeeded','failed','dead')) >= 50
    )
    SELECT w24.organization_id,
           (w24.s / NULLIF(w24.t, 0))::numeric AS s24,
           (w7.s / NULLIF(w7.t, 0))::numeric AS s7
    FROM win24 w24
    JOIN win7d w7 USING (organization_id)
  LOOP
    organization_id := r.organization_id;
    success_24h := round(coalesce(r.s24, 0), 4);
    success_7d := round(coalesce(r.s7, 0), 4);
    delta := round(coalesce(r.s7, 0) - coalesce(r.s24, 0), 4);
    alerted := false;

    IF delta >= _threshold THEN
      alerted := true;
      FOR admin_row IN
        SELECT user_id FROM public.organization_members
        WHERE organization_members.organization_id = r.organization_id
          AND role = 'admin'
          AND deleted_at IS NULL
          AND scim_active
      LOOP
        -- A-032: o INSERT ia sem organization_id (NOT NULL, default dependente
        -- de usuario logado) e derrubava a checagem inteira no cron.
        INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata)
        VALUES (
          admin_row.user_id,
          r.organization_id,
          'system',
          'Regressão no motor de scrape web',
          format('Taxa de sucesso caiu %s pp (24h: %s%% vs 7d: %s%%).',
            round(delta * 100, 1),
            round(success_24h * 100, 1),
            round(success_7d * 100, 1)),
          jsonb_build_object(
            'organization_id', r.organization_id,
            'queue_kind', 'web',
            'success_24h', success_24h,
            'success_7d', success_7d,
            'delta', delta,
            'threshold', _threshold
          )
        );
      END LOOP;
    END IF;
    RETURN NEXT;
  END LOOP;
END;
$function$;

