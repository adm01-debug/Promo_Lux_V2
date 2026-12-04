-- =============================================================================
-- Revoga EXECUTE de anon/public das funcoes de GATILHO do schema public
-- =============================================================================
-- Achado: as 29 funcoes public executaveis por anon em 2026-12-04 eram todas
-- funcoes de gatilho (pg_trigger.tgfoid) ou funcao interna chamada por outra
-- funcao. Nenhuma e RPC: `grep rpc\("nome"\) src supabase/functions` = 0.
-- O gate nao e chamada HTTP direta (o catalogo do PostgREST e alimentado pelos
-- grants de TABELA, e anon nao tem nenhum), mas reduzir a superficie de
-- execucao sem login e barato e nao quebra nada: o PostgreSQL dispara gatilho
-- sem exigir EXECUTE do papel que fez a DML.
--
-- NAO se revoga de SECURITY DEFINER cujo corpo faca INSERT/UPDATE em tabela
-- que ainda permita escrita a anon: o privilegio das funcoes chamadas dentro
-- do corpo e verificado contra o dono do objeto na criacao da funcao ou, se
-- criado com os defaults do PostgreSQL, contra quem executa. Por isso as 13
-- funcoes que escrevem em tabelas de negocio continuam como estao.
--
-- Baseline e allowlist acompanham: scripts/sql/anon-execute-baseline.txt e
-- scripts/sql/security-definer-allowlist.txt (guards bidirecionais).
-- =============================================================================

-- O REVOKE funcao por funcao abaixo sozinho nao sustenta nada no tempo: a
-- imagem do Supabase recria, a cada banco, um default privilege que devolve
-- EXECUTE para `anon` em toda funcao que `postgres` criar em `public`. Foi por
-- isso que o replay mostrava 71 funcoes abertas a anon enquanto producao tinha
-- 29: o historico revogou de PUBLIC (que vale para o futuro) mas nunca de
-- `anon`, e cada funcao nova nascia aberta de novo. Revogar `anon` no default
-- fecha a torneira. PUBLIC precisa entrar na mesma lista porque o PRIVILEGE
-- de PUBLIC e reaplicado junto (testado em replay PG17: `FROM PUBLIC, anon`).
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon;

-- service_role volta a executar por padrao. Sem isso, toda funcao criada
-- depois desta migration nasceria inacessivel para as edge functions, que usam
-- a service role -- regressao em silencio, descoberta semanas depois.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO service_role;

-- --- SECURITY DEFINER: gatilhos internos (sem escrita a partir de anon) ---
REVOKE EXECUTE ON FUNCTION public.handle_new_user()          FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_organization()  FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.log_audit_event()          FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.log_audit_event_safe()     FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.log_deal_stage_change()    FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.log_queue_sla_change()     FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.notify_on_enrichment()     FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.notify_on_workflow_complete() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.prevent_user_id_change()   FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.require_lost_reason_on_loss() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_deal_closed_at()       FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_deal_closed_at_insert() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.sync_suppression_from_recipient() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.validate_deal_stage_transition() FROM PUBLIC, anon;

-- --- SECURITY INVOKER: gatilhos e validacoes ---
REVOKE EXECUTE ON FUNCTION public.circuit_breaker_settings_touch() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.enforce_incident_public_admin()  FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.enforce_soft_delete_admin_only() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.herda_soft_delete_da_empresa()   FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.propaga_soft_delete_stakeholders() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.increment_version()              FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.ipc_config_unico_ativo()         FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.normalize_suppression_email()    FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.scrape_jobs_set_config_hash()    FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.update_automation_steps_updated_at() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column()       FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.validate_api_latency_alert_settings() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.validate_company_rating()        FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.validate_dlq_alert_settings()    FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.validate_ipc_score()             FROM PUBLIC, anon;

-- Reverter: GRANT EXECUTE ON FUNCTION public.<nome>() TO PUBLIC (nao recomendado).
