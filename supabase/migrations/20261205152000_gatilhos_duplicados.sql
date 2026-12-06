-- Segunda parte do lote de 2026-12-05
-- (docs/auditoria-planejado/08-reverificacao-2026-12-05.md, §3 - item N-T).

-- 1) Gatilhos duplicados.
--
-- Levantamento em producao (pg_trigger + pg_proc) provou 25 pares de gatilho
-- disparando a MESMA funcao na MESMA tabela, com o mesmo evento e sem clausula
-- WHEN: a definicao normalizada e identica dentro de cada par
-- (count(distinct corpo) = 1 em 24 dos 25 grupos). So foi mantido o gatilho
-- de nome mais recente (padrao trg_*), que e o criado pelas migrations atuais.
--
-- O unico grupo com definicoes diferentes e
-- deals.trg_deals_b_exige_motivo_perda (UPDATE OF stage_id) e
-- deals.trg_deals_b_exige_motivo_perda_insert (INSERT): nao sao duplicados e
-- NAO sao tocados aqui.
--
-- Efeito real que justifica a correcao:
--   * companies.notify_on_enrichment e workflow_runs.notify_on_workflow_complete
--     injetavam DUAS notificacoes por evento (INSERT duplicado em notifications);
--   * increment_version executava duas vezes por UPDATE;
--   * todo o resto gastava CPU por nada em cada escrita.

DROP TRIGGER IF EXISTS tr_update_auth_rate_limits_updated_at ON public.auth_rate_limits;

DROP TRIGGER IF EXISTS prevent_user_id_change_campaigns ON public.campaigns;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_campaigns ON public.campaigns;

DROP TRIGGER IF EXISTS tr_companies_version ON public.companies;
DROP TRIGGER IF EXISTS trg_notify_enrichment ON public.companies;
DROP TRIGGER IF EXISTS prevent_user_id_change_companies ON public.companies;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_companies ON public.companies;
DROP TRIGGER IF EXISTS update_companies_updated_at ON public.companies;
DROP TRIGGER IF EXISTS trg_validate_ipc_score ON public.companies;

DROP TRIGGER IF EXISTS tr_deals_version ON public.deals;

DROP TRIGGER IF EXISTS prevent_user_id_change_intent_signals ON public.intent_signals;

DROP TRIGGER IF EXISTS prevent_user_id_change_ipc_config ON public.ipc_config;
DROP TRIGGER IF EXISTS update_ipc_config_updated_at ON public.ipc_config;

DROP TRIGGER IF EXISTS update_lusha_contacts_updated_at ON public.lusha_contacts;
DROP TRIGGER IF EXISTS update_lusha_search_sessions_updated_at ON public.lusha_search_sessions;

DROP TRIGGER IF EXISTS prevent_user_id_change_notifications ON public.notifications;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_notifications ON public.notifications;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;

DROP TRIGGER IF EXISTS prevent_user_id_change_scrape_jobs ON public.scrape_jobs;
DROP TRIGGER IF EXISTS trg_scrape_jobs_prevent_uid_change ON public.scrape_jobs;
DROP TRIGGER IF EXISTS update_scrape_jobs_updated_at ON public.scrape_jobs;

DROP TRIGGER IF EXISTS prevent_user_id_change_scrape_results ON public.scrape_results;

DROP TRIGGER IF EXISTS prevent_user_id_change_stakeholders ON public.stakeholders;
DROP TRIGGER IF EXISTS trg_stakeholders_prevent_uid_change ON public.stakeholders;
DROP TRIGGER IF EXISTS update_stakeholders_updated_at ON public.stakeholders;

DROP TRIGGER IF EXISTS trg_workflow_runs_notify ON public.workflow_runs;
DROP TRIGGER IF EXISTS prevent_user_id_change_workflow_runs ON public.workflow_runs;

DROP TRIGGER IF EXISTS prevent_user_id_change_workflows ON public.workflows;
DROP TRIGGER IF EXISTS trg_workflows_prevent_uid_change ON public.workflows;
DROP TRIGGER IF EXISTS update_workflows_updated_at ON public.workflows;
