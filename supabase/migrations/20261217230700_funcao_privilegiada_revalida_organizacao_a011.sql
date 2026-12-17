-- =============================================================================
-- A-011 / A-014 — Função privilegiada revalida a organização do chamador
-- -----------------------------------------------------------------------------
-- Achado: seis funcoes SECURITY DEFINER com EXECUTE para `authenticated` liam
-- (ou escreviam) pelo id, sem conferir se o chamador faz parte da organizacao
-- daquele registro:
--
--   * `compute_deal_prediction(_deal_id)` e `compute_lead_score(_stakeholder_id)`:
--     com o id de um negocio ou contato de OUTRA empresa, qualquer usuario
--     logado via estagio, probabilidade, valor ponderado e os sinais do contato.
--   * `count_recent_org_violations()`: devolvia as violacoes de TODAS as
--     empresas (quem errou, em que tabela, quantas vezes).
--   * `touch_api_key(_key_id)`: marcava "ultimo uso" em chave de API alheia.
--   * `capture_db_health_snapshot()` e `fn_web_scrape_regression_check()`:
--     escreviam snapshot de saude do banco e disparavam notificacao para admin
--     de qualquer empresa — trabalho de cron, aberto a usuario comum.
--
-- Correcao: cada uma passa a exigir vinculo vivo com a organizacao do registro;
-- as duas de plataforma passam a exigir service_role ou admin DE PLATAFORMA.
--
-- A-014 (parte 1): nasce `assert_service_or_platform_admin()`, versao estrita do
-- guard central — `assert_service_or_admin()` continua existindo para o que e
-- legitimo de admin de organizacao (replay de fila, resumo por setor), porque
-- apertar a trava central de uma vez tiraria funcao de tela que o dono usa.
-- O criterio "e chamada de servico?" sai de dentro do guard para
-- `chamada_de_servico()`, para as outras funcoes reusarem sem copiar codigo.
--
-- ⚠️ Merge em `main` aplica em producao pelo Supabase Branching.
-- =============================================================================

-- --- 1) Dois tijolos reusaveis -----------------------------------------------
CREATE OR REPLACE FUNCTION public.chamada_de_servico()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _login    text := session_user;
  _raw      text;
  _claims   jsonb;
  _jwt_role text;
BEGIN
  -- pg_cron, migrations e restore abrem conexao direta como superusuario.
  IF _login IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                'supabase_storage_admin', 'supabase_realtime_admin',
                'service_role') THEN
    RETURN true;
  END IF;

  -- Edge functions usam a service_role key; o PostgREST publica o papel em
  -- request.jwt.claims. O cast e protegido: pode nao haver JWT, ou vir torto.
  _raw := nullif(current_setting('request.jwt.claims', true), '');
  IF _raw IS NOT NULL THEN
    BEGIN
      _claims := _raw::jsonb;
    EXCEPTION WHEN others THEN
      _claims := NULL;
    END;
  END IF;
  _jwt_role := coalesce(_claims ->> 'role',
                        nullif(current_setting('request.jwt.role', true), ''));

  -- coalesce obrigatorio: sem claim de papel isso seria NULL, e um `IF NOT
  -- chamada_de_servico() AND NOT ...` com NULL nao dispara o portao — o buraco
  -- voltaria calado.
  RETURN coalesce(_jwt_role = 'service_role', false);
END;
$function$;

REVOKE ALL ON FUNCTION public.chamada_de_servico() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.chamada_de_servico() TO authenticated, service_role;
COMMENT ON FUNCTION public.chamada_de_servico() IS
  'True quando quem chama e cron/migration/edge com service_role (A-011). Usada pelas funcoes que precisam separar "maquina" de "usuario logado".';

CREATE OR REPLACE FUNCTION public.assert_service_or_platform_admin()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _caller_id uuid := auth.uid();
BEGIN
  IF public.chamada_de_servico() THEN
    RETURN;
  END IF;

  IF _caller_id IS NOT NULL
     AND public.has_role(_caller_id, 'admin'::public.app_role) THEN
    RETURN;
  END IF;

  -- Fecha por padrao: a checagem manual antiga, espalhada em 13 funcoes,
  -- so reclamava quando havia usuario, entao chamada sem usuario passava.
  -- Aqui nao passa.
  RAISE EXCEPTION 'Proibido: requer service_role ou administrador da plataforma (login=%, uid=%)',
    coalesce(session_user, 'NULL'), coalesce(_caller_id::text, 'NULL')
    USING ERRCODE = '42501';
END;
$function$;

REVOKE ALL ON FUNCTION public.assert_service_or_platform_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.assert_service_or_platform_admin() TO authenticated, service_role;
COMMENT ON FUNCTION public.assert_service_or_platform_admin() IS
  'Trava estrita (A-014): so service_role ou admin de plataforma (public.user_roles). Diferente de assert_service_or_admin(), que ainda aceita admin de organizacao.';

-- --- 2) As seis funcoes do achado -------------------------------------------
-- Corpos preservados; so entram os portoes comentados abaixo.

CREATE OR REPLACE FUNCTION public.compute_deal_prediction(_deal_id uuid)
 RETURNS TABLE(win_probability integer, predicted_close_date date, weighted_value numeric, drivers jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_deal public.deals;
  v_stage public.deal_stages;
  v_drivers jsonb := '{}'::jsonb;
  v_prob int := 0;
  v_idle_days int := 0;
  v_acts int := 0;
  v_date date;
begin
  select * into v_deal from public.deals where id = _deal_id;
  if not found then
    return query select 0, null::date, 0::numeric, '{}'::jsonb;
    return;
  end if;

  -- A-011: o id do negocio vinha do cliente. Sem este portao, qualquer usuario
  -- logado lia estagio, probabilidade e valor ponderado de OUTRA empresa. A
  -- resposta e a mesma de "nao encontrado" de proposito: nao serve de oraculo
  -- para descobrir se o id existe.
  if not public.chamada_de_servico()
     and not public.is_org_member(v_deal.organization_id, auth.uid()) then
    return query select 0, null::date, 0::numeric, '{}'::jsonb;
    return;
  end if;

  select * into v_stage from public.deal_stages where id = v_deal.stage_id;

  -- base: a probabilidade que o proprio funil declara para o estagio
  v_prob := coalesce(v_stage.probability, 0);
  v_drivers := v_drivers || jsonb_build_object('probabilidade_estagio', v_prob,
    'estagio', coalesce(v_stage.name, 'sem_estagio'));

  -- deals fechados usam closed_at, nao a previsao
  select count(*) into v_acts
  from public.deal_activities where deal_id = _deal_id;

  -- tempo parado penaliza: quanto mais dias sem atividade, menor a chance
  v_idle_days := greatest(0, extract(day from now() - coalesce(
    (select max(created_at) from public.deal_activities where deal_id = _deal_id),
    v_deal.updated_at, v_deal.created_at))::int);

  -- Penalidade PROPORCIONAL, nao absoluta: subtrair pontos fixos zerava deals
  -- de estagio inicial (20% - 25 = 0). Multiplicar preserva a ordem relativa
  -- do funil e nunca zera a previsao de um deal apenas por estar parado.
  if v_idle_days > 30 then
    v_prob := round(v_prob * 0.6)::int;
    v_drivers := v_drivers || '{"fator_inatividade_30d":0.6}';
  elsif v_idle_days > 14 then
    v_prob := round(v_prob * 0.8)::int;
    v_drivers := v_drivers || '{"fator_inatividade_14d":0.8}';
  elsif v_idle_days <= 3 then
    v_prob := v_prob + 8; v_drivers := v_drivers || '{"bonus_atividade_recente":8}';
  end if;

  -- engajamento registrado (atividades) soma ate 12 pontos
  if v_acts >= 5 then
    v_prob := v_prob + 12; v_drivers := v_drivers || jsonb_build_object('bonus_atividades', 12);
  elsif v_acts >= 2 then
    v_prob := v_prob + 6; v_drivers := v_drivers || jsonb_build_object('bonus_atividades', 6);
  elsif v_acts = 0 then
    v_prob := v_prob - 5; v_drivers := v_drivers || jsonb_build_object('sem_atividades', -5);
  end if;

  v_prob := least(100, greatest(0, v_prob));

  -- data prevista: a manual quando existe, senao estimativa por estagio
  v_date := coalesce(v_deal.expected_close_date,
    (now() + make_interval(days => greatest(7, (100 - v_prob) / 2)))::date);

  return query select
    v_prob,
    v_date,
    round(coalesce(v_deal.value, 0) * v_prob / 100.0, 2),
    v_drivers || jsonb_build_object('dias_sem_atividade', v_idle_days, 'atividades', v_acts);
end;
$function$;

CREATE OR REPLACE FUNCTION public.compute_lead_score(_stakeholder_id uuid)
 RETURNS TABLE(score integer, tier text, signals jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_sh public.stakeholders;
  v_signals jsonb := '{}'::jsonb;
  v_score int := 0;
  v_seniority text;
  v_has_email boolean;
  v_has_phone boolean;
  v_has_linkedin boolean;
  v_recent_contact boolean;
  v_confidence int;
begin
  select * into v_sh from public.stakeholders where id = _stakeholder_id;
  if not found then
    return query select 0, 'cold'::text, '{}'::jsonb;
    return;
  end if;

  -- A-011: mesmo caso do negocio — contato de outra empresa devolvia os sinais
  -- (cargo, canais, confianca) para qualquer usuario logado que tivesse o id.
  if not public.chamada_de_servico()
     and not public.is_org_member(v_sh.organization_id, auth.uid()) then
    return query select 0, 'cold'::text, '{}'::jsonb;
    return;
  end if;

  v_seniority := lower(coalesce(v_sh.seniority, '') || ' ' || coalesce(v_sh.role, ''));
  v_has_email := coalesce(v_sh.email, '') <> '';
  v_has_phone := coalesce(v_sh.phone, '') <> '';
  v_has_linkedin := coalesce(v_sh.linkedin_url, '') <> '';
  v_recent_contact := v_sh.last_contacted_at is not null
                      and v_sh.last_contacted_at > now() - interval '30 days';
  v_confidence := coalesce(v_sh.confidence_score, 0);

  -- cargo: decisor vale mais que influenciador, que vale mais que usuario
  if v_seniority ~ '(ceo|cto|cfo|coo|cmo|founder|socio|sócio|diretor|director|vp|head|chief)' then
    v_score := v_score + 40; v_signals := v_signals || '{"cargo_decisor":40}';
  elsif v_seniority ~ '(gerente|manager|coordenador|coordinator|lead|lider|líder)' then
    v_score := v_score + 25; v_signals := v_signals || '{"cargo_gestor":25}';
  elsif v_seniority ~ '(analista|analyst|assistente|assistant|estagiario|estagiário|intern)' then
    v_score := v_score + 8; v_signals := v_signals || '{"cargo_operacional":8}';
  end if;

  -- canais de contato existentes
  if v_has_email then v_score := v_score + 15; v_signals := v_signals || '{"tem_email":15}'; end if;
  if v_has_phone then v_score := v_score + 10; v_signals := v_signals || '{"tem_telefone":10}'; end if;
  if v_has_linkedin then v_score := v_score + 10; v_signals := v_signals || '{"tem_linkedin":10}'; end if;

  -- engajamento recente e o sinal mais forte de intencao
  if v_recent_contact then
    v_score := v_score + 20; v_signals := v_signals || '{"contato_30d":20}';
  end if;

  -- confianca do dado de origem, escalada para no maximo 10 pontos
  if v_confidence > 0 then
    v_score := v_score + least(10, greatest(0, v_confidence / 10));
    v_signals := v_signals || jsonb_build_object('confianca_origem', least(10, greatest(0, v_confidence / 10)));
  end if;

  v_score := least(100, greatest(0, v_score));

  return query select
    v_score,
    case when v_score >= 70 then 'hot' when v_score >= 40 then 'warm' else 'cold' end,
    v_signals;
end;
$function$;

CREATE OR REPLACE FUNCTION public.count_recent_org_violations(_window_minutes integer DEFAULT 60)
 RETURNS TABLE(organization_id uuid, violation_count bigint, distinct_actors bigint, distinct_correlations bigint, top_tables jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH base AS (
    SELECT
      al.organization_id,
      al.actor_id,
      (al.new_data ->> 'kind') AS kind,
      (al.new_data ->> 'table') AS tbl,
      (al.new_data ->> 'correlation_id') AS correlation_id
    FROM public.audit_logs al
    WHERE al.table_name = '__org_violation'
      AND al.created_at >= now() - make_interval(mins => _window_minutes)
      AND (al.new_data ->> 'kind') = 'OrgMismatchError'
      AND al.organization_id IS NOT NULL
      -- A-011: devolvia as violacoes de TODAS as empresas (quem errou, em que
      -- tabela, quantas vezes). Cron e admin de plataforma continuam vendo tudo;
      -- usuario logado so ve a propria organizacao.
      AND (
        public.chamada_de_servico()
        OR public.has_role(auth.uid(), 'admin'::public.app_role)
        OR public.is_org_member(al.organization_id, auth.uid())
      )
  ),
  table_counts AS (
    SELECT organization_id, tbl, count(*) AS c
    FROM base WHERE tbl IS NOT NULL
    GROUP BY organization_id, tbl
  ),
  top_per_org AS (
    SELECT organization_id,
           jsonb_agg(jsonb_build_object('table', tbl, 'count', c) ORDER BY c DESC)
             FILTER (WHERE rn <= 5) AS top_tables
    FROM (
      SELECT organization_id, tbl, c,
             row_number() OVER (PARTITION BY organization_id ORDER BY c DESC) AS rn
      FROM table_counts
    ) t
    GROUP BY organization_id
  )
  SELECT
    b.organization_id,
    count(*)::bigint AS violation_count,
    count(DISTINCT b.actor_id)::bigint AS distinct_actors,
    count(DISTINCT b.correlation_id)::bigint AS distinct_correlations,
    COALESCE(tp.top_tables, '[]'::jsonb) AS top_tables
  FROM base b
  LEFT JOIN top_per_org tp ON tp.organization_id = b.organization_id
  GROUP BY b.organization_id, tp.top_tables;
$function$;

CREATE OR REPLACE FUNCTION public.touch_api_key(_key_id uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- A-011: marcava "ultimo uso" em chave de API de qualquer empresa. Quem
  -- valida a chave de verdade e a edge (service_role); usuario logado so mexe na
  -- chave da propria organizacao (ou na que ele mesmo criou, para as linhas
  -- antigas, sem organizacao).
  UPDATE public.api_keys SET last_used_at = now()
   WHERE id = _key_id
     AND (
       public.chamada_de_servico()
       OR public.is_org_member(organization_id, auth.uid())
       OR user_id = auth.uid()
     );
$function$;

CREATE OR REPLACE FUNCTION public.capture_db_health_snapshot()
 RETURNS db_health_snapshots
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_active      INTEGER;
  v_max         INTEGER;
  v_size        BIGINT;
  v_start       TIMESTAMPTZ;
  v_prev_start  TIMESTAMPTZ;
  v_restart     BOOLEAN := false;
  v_commits     BIGINT;
  v_rollbacks   BIGINT;
  v_deadlocks   BIGINT;
  v_blks_hit    BIGINT;
  v_blks_read   BIGINT;
  v_cache       NUMERIC(5,2);
  v_longest     NUMERIC;
  v_row         public.db_health_snapshots;
BEGIN
  -- A-011/A-014: escrever snapshot de saude do banco e trabalho de cron. Antes
  -- qualquer usuario logado podia gravar linha nessa serie.
  PERFORM public.assert_service_or_platform_admin();

  SELECT count(*) INTO v_active FROM pg_stat_activity;
  v_max  := current_setting('max_connections')::int;
  v_size := pg_database_size(current_database());
  v_start := pg_postmaster_start_time();

  SELECT xact_commit, xact_rollback, deadlocks, blks_hit, blks_read
    INTO v_commits, v_rollbacks, v_deadlocks, v_blks_hit, v_blks_read
  FROM pg_stat_database WHERE datname = current_database();

  v_cache := CASE WHEN (v_blks_hit + v_blks_read) > 0
    THEN ROUND(100.0 * v_blks_hit / (v_blks_hit + v_blks_read), 2) ELSE 100 END;

  SELECT COALESCE(EXTRACT(EPOCH FROM max(now() - query_start)), 0)
    INTO v_longest
  FROM pg_stat_activity
  WHERE state = 'active' AND query NOT ILIKE '%pg_stat_activity%';

  SELECT postmaster_start INTO v_prev_start
  FROM public.db_health_snapshots
  ORDER BY captured_at DESC LIMIT 1;

  IF v_prev_start IS NOT NULL AND v_prev_start <> v_start THEN
    v_restart := true;
  END IF;

  INSERT INTO public.db_health_snapshots (
    active_connections, max_connections, connection_pct, db_size_bytes,
    postmaster_start, restart_detected, commits, rollbacks, deadlocks,
    cache_hit_ratio, longest_query_secs
  ) VALUES (
    v_active, v_max, ROUND(100.0 * v_active / NULLIF(v_max,0), 2), v_size,
    v_start, v_restart, v_commits, v_rollbacks, v_deadlocks,
    v_cache, ROUND(v_longest, 2)
  ) RETURNING * INTO v_row;

  RETURN v_row;
END;
$function$;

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
        WHERE organization_members.organization_id = r.organization_id AND role = 'admin'
      LOOP
        INSERT INTO public.notifications (user_id, type, title, message, metadata)
        VALUES (
          admin_row.user_id,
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
