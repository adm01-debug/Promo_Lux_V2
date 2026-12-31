-- Desfazer da E018 (20261227140018): as 9 funcoes de administracao voltam a ser RPC para
-- `authenticated`. Nao apaga nada; so devolve o EXECUTE.
\set ON_ERROR_STOP on
BEGIN;
GRANT EXECUTE ON FUNCTION api_latency_percentiles(text,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION audit_stream_set_active(uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION can_access(uuid,uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION dlq_top_reasons(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION enqueue_scrape_task(uuid,text,jsonb,integer,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION get_hubspot_api_key(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION is_service_role() TO authenticated;
GRANT EXECUTE ON FUNCTION seed_default_lost_reasons(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION workflow_run_aguardando(uuid) TO authenticated;
COMMIT;
