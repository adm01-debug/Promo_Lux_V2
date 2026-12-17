-- =============================================================================
-- A-014 (parte 2) — As 13 funcoes com a checagem manual fail-open
-- -----------------------------------------------------------------------------
-- Achado: 13 funcoes privilegiadas checavam acesso assim:
--
--     IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin')
--
-- Ou seja: so reclamavam QUANDO HAVIA usuario. Chamada sem usuario (contexto
-- sem JWT, claims tortas, qualquer caminho que nao popule `auth.uid()`) passava
-- direto — fail-open, o oposto do que uma trava deve fazer.
--
-- Agora as 12 de plataforma chamam `public.assert_service_or_platform_admin()`
-- (nasceu na migration da A-011): service_role/cron OU admin de plataforma, e
-- recusa por padrao. O criterio para usuario logado continua o mesmo
-- (`has_role(admin)`), entao nenhuma tela perde funcao — inclusive o botao
-- "reiniciar disjuntor" do painel de monitoramento, que ja exigia isso.
--
-- `log_automation_event` e caso de organizacao, nao de plataforma: passa a
-- exigir chamada de servico OU vinculo vivo com a organizacao indicada.
--
-- Nenhum corpo muda alem do portao.
--
-- ⚠️ Merge em `main` aplica em producao pelo Supabase Branching.
-- =============================================================================

-- --- capture_api_latency_snapshots ---
CREATE OR REPLACE FUNCTION public.capture_api_latency_snapshots(_hours integer DEFAULT 1)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  INSERT INTO public.api_latency_snapshots (
    organization_id, path, requests, errors, error_rate, p50_ms, p95_ms, p99_ms
  )
  SELECT
    l.organization_id,
    l.path,
    count(*)::bigint,
    count(*) FILTER (WHERE l.status_code >= 500)::bigint,
    ROUND(100.0 * count(*) FILTER (WHERE l.status_code >= 500) / NULLIF(count(*), 0), 2),
    ROUND(percentile_cont(0.5) WITHIN GROUP (ORDER BY l.duration_ms)::numeric, 0),
    ROUND(percentile_cont(0.95) WITHIN GROUP (ORDER BY l.duration_ms)::numeric, 0),
    ROUND(percentile_cont(0.99) WITHIN GROUP (ORDER BY l.duration_ms)::numeric, 0)
  FROM public.api_request_logs l
  JOIN public.organizations o ON o.id = l.organization_id
  WHERE l.created_at >= now() - make_interval(hours => GREATEST(_hours, 1))
    AND l.organization_id IS NOT NULL
  GROUP BY l.organization_id, l.path;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

-- --- capture_circuit_breaker_snapshots ---
CREATE OR REPLACE FUNCTION public.capture_circuit_breaker_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  INSERT INTO public.circuit_breaker_snapshots
    (service_name, state, failure_count, threshold, opened_at, last_failure_at)
  SELECT service_name, state, COALESCE(failure_count, 0), COALESCE(threshold, 5),
         opened_at, last_failure_at
  FROM public.circuit_breakers;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

-- --- capture_dlq_health_snapshots ---
CREATE OR REPLACE FUNCTION public.capture_dlq_health_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  INSERT INTO public.dlq_health_snapshots (
    organization_id, queue_kind, total_items, pending_items,
    replayed_items, oldest_pending_age_secs
  )
  WITH filas AS (
    SELECT 'scrape'::text AS kind, d.organization_id, d.replayed_at, d.failed_at
    FROM public.scrape_dead_letter d
    UNION ALL
    SELECT 'web', w.organization_id, w.replayed_at, w.failed_at
    FROM public.web_scrape_dead_letter w
    UNION ALL
    -- A DLQ do Instagram nao tem replayed_at/failed_at: usa first_seen_at como
    -- referencia de idade e conta tudo como pendente (a tabela so guarda o que
    -- ainda nao foi resolvido; o resolvido vai para instagram_scrape_results).
    SELECT 'instagram', i.organization_id, NULL::timestamptz, i.first_seen_at
    FROM public.instagram_scrape_dead_letter i
  ), agregado AS (
    SELECT
      f.kind,
      f.organization_id,
      count(*)::bigint AS total_items,
      count(*) FILTER (WHERE f.replayed_at IS NULL)::bigint AS pending_items,
      count(*) FILTER (WHERE f.replayed_at IS NOT NULL)::bigint AS replayed_items,
      COALESCE(
        EXTRACT(EPOCH FROM (
          now() - min(f.failed_at) FILTER (WHERE f.replayed_at IS NULL)
        )),
        0
      )::numeric AS oldest_pending_age_secs
    FROM filas f
    GROUP BY f.kind, f.organization_id
  )
  SELECT
    a.organization_id,
    a.kind,
    a.total_items,
    a.pending_items,
    a.replayed_items,
    a.oldest_pending_age_secs
  FROM agregado a
  JOIN public.organizations o ON o.id = a.organization_id;

  -- Grava o zero explicito: toda organizacao recebe uma linha por fila,
  -- mesmo sem nenhum item morto, para que a serie temporal nao tenha buracos.
  INSERT INTO public.dlq_health_snapshots (
    organization_id, queue_kind, total_items, pending_items,
    replayed_items, oldest_pending_age_secs
  )
  SELECT o.id, k.kind, 0, 0, 0, 0
  FROM public.organizations o
  CROSS JOIN (VALUES ('scrape'), ('web'), ('instagram')) AS k(kind)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.dlq_health_snapshots s
    WHERE s.organization_id = o.id
      AND s.queue_kind = k.kind
      AND s.captured_at >= now() - interval '1 second'
  );

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

-- --- capture_instagram_dlq_health_snapshots ---
CREATE OR REPLACE FUNCTION public.capture_instagram_dlq_health_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  INSERT INTO public.dlq_health_snapshots (
    organization_id, queue_kind, total_items, pending_items, replayed_items, oldest_pending_age_secs
  )
  SELECT
    d.organization_id,
    'instagram'::text,
    count(*)::bigint,
    count(*)::bigint,
    0::bigint,
    COALESCE(EXTRACT(EPOCH FROM (now() - min(d.first_seen_at))), 0)::numeric
  FROM public.instagram_scrape_dead_letter d
  JOIN public.organizations o ON o.id = d.organization_id
  GROUP BY d.organization_id;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

-- --- capture_web_dlq_health_snapshots ---
CREATE OR REPLACE FUNCTION public.capture_web_dlq_health_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  INSERT INTO public.dlq_health_snapshots (
    organization_id, queue_kind, total_items, pending_items, replayed_items, oldest_pending_age_secs
  )
  SELECT
    d.organization_id,
    'web'::text,
    count(*)::bigint,
    count(*) FILTER (WHERE d.replayed_at IS NULL)::bigint,
    count(*) FILTER (WHERE d.replayed_at IS NOT NULL)::bigint,
    COALESCE(
      EXTRACT(EPOCH FROM (now() - min(d.failed_at) FILTER (WHERE d.replayed_at IS NULL))),
      0
    )::numeric
  FROM public.web_scrape_dead_letter d
  JOIN public.organizations o ON o.id = d.organization_id
  GROUP BY d.organization_id;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

-- --- evaluate_api_latency_alerts ---
CREATE OR REPLACE FUNCTION public.evaluate_api_latency_alerts(_p95_critical_ms integer DEFAULT 1500, _consecutive integer DEFAULT 3, _cooldown_hours integer DEFAULT 6)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rec record; v_pc integer; v_cons integer; v_cd integer; v_enabled boolean;
  v_recent integer; v_peak numeric; v_last timestamptz; v_admin uuid; v_notified integer; v_alerts integer := 0;
  v_er_crit numeric; v_er_recent integer; v_er_peak numeric; v_er_requests bigint;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();
  FOR v_rec IN SELECT DISTINCT organization_id, path FROM public.api_latency_snapshots WHERE captured_at >= now() - interval '24 hours' LOOP
    SELECT s.p95_critical_ms, s.consecutive, s.cooldown_hours, s.enabled, s.error_rate_critical_pct INTO v_pc, v_cons, v_cd, v_enabled, v_er_crit FROM public.api_latency_alert_settings s WHERE s.organization_id = v_rec.organization_id;
    v_pc := COALESCE(v_pc, _p95_critical_ms); v_cons := COALESCE(v_cons, _consecutive); v_cd := COALESCE(v_cd, _cooldown_hours); v_enabled := COALESCE(v_enabled, true); v_er_crit := COALESCE(v_er_crit, 5);
    IF NOT v_enabled THEN CONTINUE; END IF;

    -- 1) p95 acima do limite critico em todos os ultimos ciclos.
    SELECT count(*) FILTER (WHERE p95_ms >= GREATEST(v_pc, 1)), max(p95_ms) INTO v_recent, v_peak FROM (SELECT p95_ms FROM public.api_latency_snapshots WHERE organization_id = v_rec.organization_id AND path = v_rec.path ORDER BY captured_at DESC LIMIT GREATEST(v_cons, 1)) s;
    IF v_recent >= GREATEST(v_cons, 1) THEN
      SELECT max(created_at) INTO v_last FROM public.api_latency_alert_history WHERE organization_id = v_rec.organization_id AND path = v_rec.path AND error_rate IS NULL;
      IF v_last IS NULL OR v_last <= now() - make_interval(hours => GREATEST(v_cd, 1)) THEN
        v_notified := 0;
        FOR v_admin IN SELECT om.user_id FROM public.organization_members om WHERE om.organization_id = v_rec.organization_id AND om.role = 'admin' LOOP
          INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata) VALUES (v_admin, v_rec.organization_id, 'system', 'Latência crítica de API', format('Rota "%s" com p95 %s ms por %s ciclos consecutivos.', v_rec.path, round(v_peak), GREATEST(v_cons, 1)), jsonb_build_object('kind','api_latency_critical','path', v_rec.path, 'p95_ms', v_peak));
          v_notified := v_notified + 1; v_alerts := v_alerts + 1;
        END LOOP;
        INSERT INTO public.api_latency_alert_history (organization_id, path, p95_ms, p95_critical_ms, consecutive, admins_notified) VALUES (v_rec.organization_id, v_rec.path, COALESCE(v_peak, 0), v_pc, GREATEST(v_cons, 1), v_notified);
      END IF;
    END IF;

    -- 2) taxa de erro 5xx acima do limite em todos os ultimos ciclos. Cobre a
    -- falha que nao aparece no p95 (500 rapido) e a rota que responde rapido
    -- enquanto erra tudo.
    SELECT count(*) FILTER (WHERE s.errors > 0 AND s.error_rate >= GREATEST(v_er_crit, 0)),
           COALESCE(max(s.error_rate) FILTER (WHERE s.errors > 0), 0),
           COALESCE(sum(s.requests), 0)::bigint
      INTO v_er_recent, v_er_peak, v_er_requests
      FROM (SELECT errors, error_rate, requests FROM public.api_latency_snapshots WHERE organization_id = v_rec.organization_id AND path = v_rec.path ORDER BY captured_at DESC LIMIT GREATEST(v_cons, 1)) s;
    IF v_er_recent >= GREATEST(v_cons, 1) THEN
      SELECT max(created_at) INTO v_last FROM public.api_latency_alert_history WHERE organization_id = v_rec.organization_id AND path = v_rec.path AND error_rate IS NOT NULL;
      IF v_last IS NULL OR v_last <= now() - make_interval(hours => GREATEST(v_cd, 1)) THEN
        v_notified := 0;
        FOR v_admin IN SELECT om.user_id FROM public.organization_members om WHERE om.organization_id = v_rec.organization_id AND om.role = 'admin' LOOP
          INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata) VALUES (v_admin, v_rec.organization_id, 'system', 'Erro 5xx na API', format('Rota "%s" com %s%% de erro 5xx por %s ciclos consecutivos.', v_rec.path, round(v_er_peak, 2), GREATEST(v_cons, 1)), jsonb_build_object('kind','api_error_rate_critical','path', v_rec.path, 'error_rate', v_er_peak, 'error_rate_critical_pct', v_er_crit));
          v_notified := v_notified + 1; v_alerts := v_alerts + 1;
        END LOOP;
        INSERT INTO public.api_latency_alert_history (organization_id, path, p95_ms, p95_critical_ms, consecutive, admins_notified, error_rate, error_rate_critical_pct, requests) VALUES (v_rec.organization_id, v_rec.path, COALESCE(v_peak, 0), v_pc, GREATEST(v_cons, 1), v_notified, v_er_peak, v_er_crit, v_er_requests);
      END IF;
    END IF;
  END LOOP;
  RETURN v_alerts;
END;
$function$;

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
      SELECT ur.user_id
      FROM public.user_roles ur
      WHERE ur.role = 'admin'
    LOOP
      INSERT INTO public.notifications (type, title, message, metadata, user_id)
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
        v_admin.user_id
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

-- --- evaluate_dlq_alerts ---
CREATE OR REPLACE FUNCTION public.evaluate_dlq_alerts(_pending_critical integer DEFAULT 100, _consecutive integer DEFAULT 3, _cooldown_hours integer DEFAULT 6)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_org uuid; v_pc integer; v_cons integer; v_cd integer; v_enabled boolean;
  v_recent integer; v_pending bigint; v_last timestamptz; v_admin uuid;
  v_notified integer; v_alerts integer := 0;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  FOR v_org IN
    SELECT DISTINCT organization_id FROM public.dlq_health_snapshots
    WHERE captured_at >= now() - interval '24 hours'
  LOOP
    SELECT s.pending_critical, s.consecutive, s.cooldown_hours, s.enabled
      INTO v_pc, v_cons, v_cd, v_enabled
      FROM public.dlq_alert_settings s WHERE s.organization_id = v_org;
    v_pc := COALESCE(v_pc, _pending_critical);
    v_cons := COALESCE(v_cons, _consecutive);
    v_cd := COALESCE(v_cd, _cooldown_hours);
    v_enabled := COALESCE(v_enabled, true);
    IF NOT v_enabled THEN CONTINUE; END IF;

    SELECT count(*) FILTER (WHERE pending_items >= GREATEST(v_pc, 1)), max(pending_items)
      INTO v_recent, v_pending
      FROM (
        SELECT pending_items FROM public.dlq_health_snapshots
        WHERE organization_id = v_org ORDER BY captured_at DESC LIMIT GREATEST(v_cons, 1)
      ) s;
    IF v_recent < GREATEST(v_cons, 1) THEN CONTINUE; END IF;

    SELECT max(created_at) INTO v_last FROM public.notifications
    WHERE type = 'system' AND metadata->>'kind' = 'dlq_critical'
      AND (metadata->>'organization_id')::uuid = v_org;
    IF v_last IS NOT NULL AND v_last > now() - make_interval(hours => GREATEST(v_cd, 1)) THEN
      CONTINUE;
    END IF;

    v_notified := 0;
    FOR v_admin IN
      SELECT om.user_id FROM public.organization_members om
      WHERE om.organization_id = v_org AND om.role = 'admin'
    LOOP
      INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata)
      VALUES (v_admin, v_org, 'system', 'DLQ em nivel critico',
        format('Fila DLQ com %s itens pendentes.', v_pending),
        jsonb_build_object(
          'kind', 'dlq_critical', 'organization_id', v_org,
          'pending_items', v_pending, 'consecutive', GREATEST(v_cons, 1)
        ));
      v_notified := v_notified + 1;
      v_alerts := v_alerts + 1;
    END LOOP;

    INSERT INTO public.dlq_alert_history (
      organization_id, pending_items, pending_critical, consecutive, admins_notified
    ) VALUES (v_org, v_pending, v_pc, GREATEST(v_cons, 1), v_notified);
  END LOOP;

  RETURN v_alerts;
END;
$function$;

-- --- prune_api_latency_snapshots ---
CREATE OR REPLACE FUNCTION public.prune_api_latency_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  WITH del AS (
    DELETE FROM public.api_latency_snapshots
    WHERE captured_at < now() - interval '30 days'
    RETURNING 1
  )
  SELECT count(*) INTO v_count FROM del;
  RETURN v_count;
END;
$function$;

-- --- prune_dlq_health_snapshots ---
CREATE OR REPLACE FUNCTION public.prune_dlq_health_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  WITH del AS (
    DELETE FROM public.dlq_health_snapshots
    WHERE captured_at < now() - interval '30 days'
    RETURNING 1
  )
  SELECT count(*) INTO v_count FROM del;
  RETURN v_count;
END;
$function$;

-- --- prune_pg_net_health_snapshots ---
CREATE OR REPLACE FUNCTION public.prune_pg_net_health_snapshots(retention_days integer DEFAULT 90)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  deleted_count integer;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();
  DELETE FROM public.pg_net_health_snapshots
  WHERE created_at < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$function$;

-- --- reset_circuit_breaker ---
CREATE OR REPLACE FUNCTION public.reset_circuit_breaker(_service_name text)
 RETURNS circuit_breakers
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_row public.circuit_breakers;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  IF _service_name IS NULL OR length(trim(_service_name)) = 0 THEN
    RAISE EXCEPTION 'service_name é obrigatório';
  END IF;

  UPDATE public.circuit_breakers
  SET state = 'closed',
      failure_count = 0,
      last_failure_at = NULL,
      opened_at = NULL
  WHERE service_name = _service_name
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Circuit breaker não encontrado: %', _service_name;
  END IF;

  RETURN v_row;
END;
$function$;

-- --- log_automation_event ---
CREATE OR REPLACE FUNCTION public.log_automation_event(_organization_id uuid, _phase text, _status text, _level text DEFAULT 'info'::text, _message text DEFAULT NULL::text, _failure_reason text DEFAULT NULL::text, _error_detail text DEFAULT NULL::text, _source text DEFAULT 'system'::text, _workflow_id uuid DEFAULT NULL::uuid, _run_id uuid DEFAULT NULL::uuid, _scrape_job_id uuid DEFAULT NULL::uuid, _queue_task_id uuid DEFAULT NULL::uuid, _step_name text DEFAULT NULL::text, _step_index integer DEFAULT NULL::integer, _http_status integer DEFAULT NULL::integer, _transient boolean DEFAULT NULL::boolean, _duration_ms integer DEFAULT NULL::integer, _attempt integer DEFAULT NULL::integer, _max_attempts integer DEFAULT NULL::integer, _correlation_id uuid DEFAULT NULL::uuid, _worker_id text DEFAULT NULL::text, _metadata jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_id uuid;
BEGIN
  IF _organization_id IS NULL THEN
    RAISE EXCEPTION 'organization_id é obrigatório';
  END IF;

  -- Usuário autenticado só registra na própria organização;
  -- o worker do sistema (service_role, auth.uid() NULL) registra em qualquer uma.
  IF NOT public.chamada_de_servico()
     AND NOT public.is_org_member(_organization_id, auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado à organização' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.automation_execution_logs (
    organization_id, user_id, workflow_id, run_id, scrape_job_id, queue_task_id,
    source, step_name, step_index, phase, status, level, message,
    failure_reason, error_detail, http_status, transient, duration_ms,
    attempt, max_attempts, correlation_id, worker_id, metadata
  ) VALUES (
    _organization_id, auth.uid(), _workflow_id, _run_id, _scrape_job_id, _queue_task_id,
    COALESCE(_source, 'system'), _step_name, _step_index, _phase, _status, COALESCE(_level,'info'), _message,
    _failure_reason, _error_detail, _http_status, _transient, _duration_ms,
    _attempt, _max_attempts, _correlation_id, _worker_id, COALESCE(_metadata, '{}'::jsonb)
  ) RETURNING id INTO v_id;

  RETURN v_id;
END;
$function$;
