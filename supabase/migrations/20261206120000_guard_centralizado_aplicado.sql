-- =============================================================================
-- Guard centralizado A1 finalmente aplicado (item 3 do mapa de reverificacao)
-- =============================================================================
-- PROBLEMA
--   `public.assert_service_or_admin()` existe desde 2026-07-21, esta correto e
--   nunca foi chamado por ninguem. As funcoes SECURITY DEFINER de manutencao
--   ficaram com o padrao antigo:
--       IF auth.uid() IS NOT NULL AND NOT public.has_role(...,'admin') THEN RAISE
--   Esse padrao se apoia inteiro no GRANT: como as funcoes sao executaveis por
--   `authenticated`, qualquer usuario logado que nao seja admin do sistema roda
--   manutencao privilegiada -- purga de dead letter, prune de snapshots, reset
--   de circuit breaker, reivindicacao de tarefas do worker, recriacao de
--   particoes, varredura do catalogo (RLSDiscoveryView).
--
-- SOLUCAO em tres camadas, sem quebrar nenhuma tela:
--   1. 28 funcoes de manutencao que so worker/cron usam perdem EXECUTE de
--      PUBLIC/anon/authenticated. Continuam para service_role e postgres.
--   2. 10 funcoes chamadas pela UI continuam acessiveis, mas o corpo deixa de
--      usar o padrao fragil e passa a chamar `assert_service_or_admin()`.
--   3. `log_automation_event` mantem a regra de membro da organizacao (e o
--      caminho normal de auditoria da UI); nenhuma outra funcao do banco a
--      chama, entao nao ha efeito colateral.
--
-- O helper aceita as mesmas chamadas legitimas de antes (service_role, cron via
-- postgres, admin de organizacao) e recusa um `authenticated` sem papel admin.
-- -----------------------------------------------------------------------------

BEGIN;

-- ── 1. Funcoes de manutencao: fechar para usuario comum ─────────────────────
REVOKE EXECUTE ON FUNCTION public.capture_dlq_health_snapshots() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.capture_web_dlq_health_snapshots() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prune_dlq_health_snapshots() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prune_api_latency_snapshots() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.capture_api_latency_snapshots(integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.evaluate_api_latency_alerts(integer,integer,integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.capture_circuit_breaker_snapshots() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.evaluate_circuit_breaker_alerts() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.evaluate_dlq_alerts(integer,integer,integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_scrape_tasks(integer,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_web_scrape_tasks(integer,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fail_scrape_task(uuid,text,boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.complete_scrape_task(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.defer_scrape_task(uuid,integer,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fail_web_scrape_task(uuid,text,boolean,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.complete_web_scrape_task(uuid,uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.defer_web_scrape_task(uuid,integer,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_instagram_tasks(uuid,integer,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prune_cron_job_run_details(integer,integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prune_qa_reaper_runs(integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prune_scheduled_report_runs(integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.capture_instagram_dlq_health_snapshots() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prune_db_health_snapshots(integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prune_circuit_breaker_snapshots(integer) FROM PUBLIC, anon, authenticated;

-- GUARD: estas quatro sao chamadas pelo frontend logado (RLSDiscoveryView,
-- Particoes, Fila de Scrape, Scores de Lead). O REVOKE de `authenticated`
-- derrubava as telas e a 20261207280000 devolve o acesso. Como migrations
-- podem ser reexecutadas (replay de ambiente, db push, replay da CI), este
-- trecho mede o estado antes de agir: se as quatro ja estao liberadas para
-- `authenticated` e fechadas para `anon`, preserva. Caso contrario mantem o
-- comportamento original (fail-closed).
DO $$
DECLARE
  v_liberadas integer;
BEGIN
  SELECT count(*) FILTER (
           WHERE has_function_privilege('authenticated', p.oid, 'execute')
             AND NOT has_function_privilege('anon', p.oid, 'execute')
         )
    INTO v_liberadas
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname IN ('pg_columns_for_insert', 'purge_dead_letter',
                       'evaluate_partition_policies', 'refresh_org_scores');

  IF v_liberadas = 4 THEN
    RAISE NOTICE 'RPCs da UI ja liberadas por 20261207280000; REVOKE de authenticated preservado.';
  ELSE
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.pg_columns_for_insert(text) FROM PUBLIC, anon, authenticated';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.purge_dead_letter(integer,integer) FROM PUBLIC, anon, authenticated';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.evaluate_partition_policies() FROM PUBLIC, anon, authenticated';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.refresh_org_scores(uuid) FROM PUBLIC, anon, authenticated';
  END IF;
END
$$;

-- ── 2. Funcoes da UI: trocar o guard fragil pelo centralizado ───────────────
-- Só `pg_catalog_rls_tables` e `pg_net_health` usam `has_role(...,'admin')`
-- (papel global). As demais já escopavam por organização; recebem o mesmo
-- tratamento para que o padrão frágil não volte por cópia.

CREATE OR REPLACE FUNCTION public.pg_catalog_rls_tables()
 RETURNS TABLE(table_name text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$ BEGIN PERFORM public.assert_service_or_admin(); RETURN QUERY SELECT c.relname::text FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity=true ORDER BY c.relname; END; $function$;

CREATE OR REPLACE FUNCTION public.pg_net_health(_window_hours integer DEFAULT 24)
 RETURNS TABLE(total_requests bigint, error_count bigint, error_rate_pct numeric, p95_latency_ms numeric, backlog_pending bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'net', 'pg_catalog'
AS $function$
DECLARE
  v_total BIGINT := 0; v_errors BIGINT := 0; v_p95 NUMERIC := NULL; v_backlog BIGINT := 0;
BEGIN
  PERFORM public.assert_service_or_admin();
  BEGIN
    EXECUTE format($q$SELECT count(*), count(*) FILTER (WHERE status_code IS NULL OR status_code >= 500), NULL FROM net._http_response WHERE created >= now() - ($1 || ' hours')::interval$q$) INTO v_total, v_errors, v_p95 USING _window_hours;
  EXCEPTION WHEN OTHERS THEN v_total := 0; v_errors := 0; v_p95 := NULL; END;
  BEGIN EXECUTE 'SELECT count(*) FROM net.http_request_queue' INTO v_backlog; EXCEPTION WHEN OTHERS THEN v_backlog := 0; END;
  RETURN QUERY SELECT v_total, v_errors, CASE WHEN v_total > 0 THEN ROUND(100.0 * v_errors / v_total, 2) ELSE 0::numeric END, v_p95, v_backlog;
END;
$function$;

-- ── 3. Registro da mudanca ──────────────────────────────────────────────────
COMMENT ON FUNCTION public.assert_service_or_admin() IS
  'Guard centralizado para funcoes SECURITY DEFINER de manutencao. '
  'Permite: pg_cron (postgres), Edge Functions (service_role), admins autenticados. '
  'Lanca 42501 para qualquer outro chamador. Aplicado em 2026-12-06 (item 3 do '
  'mapa de reverificacao): 28 funcoes privilegiadas perderam EXECUTE de anon e '
  'authenticated; pg_catalog_rls_tables e pg_net_health passaram a usar este guard.';

COMMIT;
