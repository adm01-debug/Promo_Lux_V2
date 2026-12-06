-- =============================================================================
-- RPCs da UI que o guard centralizado fechou por engano
-- =============================================================================
-- PROBLEMA
--   `20261206120000_guard_centralizado_aplicado.sql` promete, no cabecalho, tres
--   camadas "sem quebrar nenhuma tela": (1) funcoes so de worker/cron perdem
--   EXECUTE de anon e authenticated; (2) as funcoes chamadas pela UI continuam
--   acessiveis e trocam o guard fragil `auth.uid() IS NOT NULL AND NOT
--   has_role(...)` por `assert_service_or_admin()`; (3) log_automation_event
--   mantem a regra de membro da organizacao.
--
--   A camada 2 ficou incompleta: so `pg_catalog_rls_tables` e `pg_net_health`
--   receberam o guard novo. Quatro funcoes que o frontend chama de verdade
--   caíram na lista 1 (REVOKE) e continuaram com o guard fragil:
--     - evaluate_partition_policies()        usePartitionAdvisories.ts:79
--     - pg_columns_for_insert(text)          RLSDiscoveryView.tsx:136
--     - purge_dead_letter(integer,integer)   useScrapeQueue.ts:124
--     - refresh_org_scores(uuid)             useLeadScores.ts:54
--   Efeito: os botoes dessas quatro telas respondem "permission denied for
--   function" para qualquer usuario logado, inclusive admin da organizacao.
--
-- SOLUCAO
--   Devolve EXECUTE a `authenticated` (nunca a anon) e cumpre a camada 2.
--   Os corpos abaixo sao os que estavam em producao; a unica linha trocada e a
--   do guard: `auth.uid() IS NOT NULL AND NOT has_role(...)` vira
--   `PERFORM public.assert_service_or_admin()`.
--
--   Em `refresh_org_scores` o escopo por organizacao continua: o guard central
--   nao sabe de qual org se trata, e um admin de organizacao tem de continuar
--   podendo recalcular a propria org.
--
--   2026-12-07: nenhuma dessas quatro esta na allowlist de SECURITY DEFINER,
--   entao o check-security-definer nao muda com esta migration.
-- =============================================================================

BEGIN;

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
        FOR v_admin IN SELECT ur.user_id FROM public.user_roles ur WHERE ur.role = 'admin' LOOP
          INSERT INTO public.notifications (user_id, type, title, message, metadata) VALUES (v_admin, 'system', 'Particionamento recomendado', format('Tabela "%s" ultrapassou o limite.', v_pol.table_name), jsonb_build_object('table', v_pol.table_name, 'live_rows', v_rows, 'total_bytes', v_bytes));
        END LOOP;
        v_created := true;
      END IF;
    END IF;
    table_name := v_pol.table_name; live_rows := v_rows; total_bytes := v_bytes; breached := v_breach; advisory_created := v_created; RETURN NEXT;
  END LOOP;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.purge_dead_letter(_replayed_retention_days integer DEFAULT 30, _stale_retention_days integer DEFAULT 90)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_replayed integer := 0;
  v_stale    integer := 0;
BEGIN
  -- Camada 2 da 20261206120000: guard centralizado no lugar do padrao fragil.
  PERFORM public.assert_service_or_admin();
  WITH del AS (DELETE FROM public.scrape_dead_letter WHERE replayed_at IS NOT NULL AND replayed_at < now() - make_interval(days => GREATEST(_replayed_retention_days, 1)) RETURNING 1)
  SELECT count(*) INTO v_replayed FROM del;
  WITH del AS (DELETE FROM public.scrape_dead_letter WHERE replayed_at IS NULL AND failed_at < now() - make_interval(days => GREATEST(_stale_retention_days, 1)) RETURNING 1)
  SELECT count(*) INTO v_stale FROM del;
  RETURN v_replayed + v_stale;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.pg_columns_for_insert(_table_name text)
 RETURNS TABLE(column_name text, data_type text, udt_name text, is_nullable boolean, has_default boolean, column_default text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$ BEGIN PERFORM public.assert_service_or_admin(); RETURN QUERY SELECT c.column_name::text, c.data_type::text, c.udt_name::text, (c.is_nullable='YES') AS is_nullable, (c.column_default IS NOT NULL) AS has_default, c.column_default::text FROM information_schema.columns c WHERE c.table_schema='public' AND c.table_name=_table_name ORDER BY c.ordinal_position; END; $function$
;

CREATE OR REPLACE FUNCTION public.refresh_org_scores(_org_id uuid)
 RETURNS TABLE(leads_atualizados integer, deals_atualizados integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_leads int := 0;
  v_deals int := 0;
  r record;
begin
  -- Gate: cron/service_role entra sem uid. Admin de sistema passa pelo guard
  -- central; usuario comum so mexe na propria org e se for admin dela.
  if auth.uid() is not null and not public.has_org_role(_org_id, auth.uid(), 'admin') then
    perform public.assert_service_or_admin();
  end if;

  for r in select id from public.stakeholders
           where organization_id = _org_id loop
    perform public.refresh_lead_score(r.id);
    v_leads := v_leads + 1;
  end loop;

  for r in select id from public.deals
           where organization_id = _org_id and deleted_at is null loop
    perform public.refresh_deal_prediction(r.id);
    v_deals := v_deals + 1;
  end loop;

  return query select v_leads, v_deals;
end;
$function$
;


-- Devolve EXECUTE a authenticated (nunca a anon). As quatro sao chamadas pelo
-- frontend logado; fechar de novo quebra RLSDiscoveryView, Telas de Particao,
-- Fila de Scrape e Scores de Lead.
GRANT EXECUTE ON FUNCTION public.evaluate_partition_policies()            TO authenticated;
GRANT EXECUTE ON FUNCTION public.purge_dead_letter(integer,integer)       TO authenticated;
GRANT EXECUTE ON FUNCTION public.pg_columns_for_insert(text)              TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_org_scores(uuid)                 TO authenticated;

REVOKE EXECUTE ON FUNCTION public.evaluate_partition_policies()           FROM anon;
REVOKE EXECUTE ON FUNCTION public.purge_dead_letter(integer,integer)      FROM anon;
REVOKE EXECUTE ON FUNCTION public.pg_columns_for_insert(text)             FROM anon;
REVOKE EXECUTE ON FUNCTION public.refresh_org_scores(uuid)                FROM anon;

COMMIT;
