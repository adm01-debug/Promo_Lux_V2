-- Itens N-T, N-K e N-R da reverificacao, medidos em producao em 2026-12-07.

-- ---------- N-T: o mesmo gatilho criado mais de uma vez ----------
-- increment_version rodava 2x por UPDATE (a funcao faz NEW.version = OLD + 1),
-- entao a versao pulava de 2 em 2. EditCompanyDialog:270 usa
-- `.eq("version", currentVersion)` como trava otimista: a 2a edicao de uma
-- empresa falhava com 0 linhas em silencio (o mesmo vale para deals).
-- notify_on_enrichment 2x gerava duas notificacoes iguais por empresa.
-- Os demais (prevent_user_id_change 3x, validate_ipc_score 2x,
-- update_updated_at_column 2x) eram apenas custo extra em cada UPDATE.
DROP TRIGGER IF EXISTS tr_companies_version               ON public.companies;
DROP TRIGGER IF EXISTS tr_deals_version                   ON public.deals;
DROP TRIGGER IF EXISTS trg_notify_enrichment              ON public.companies;
DROP TRIGGER IF EXISTS trg_companies_prevent_uid_change   ON public.companies;
DROP TRIGGER IF EXISTS trg_companies_validate_ipc         ON public.companies;
DROP TRIGGER IF EXISTS update_companies_updated_at        ON public.companies;
DROP TRIGGER IF EXISTS update_profiles_updated_at         ON public.profiles;
DROP TRIGGER IF EXISTS update_stakeholders_updated_at     ON public.stakeholders;
DROP TRIGGER IF EXISTS prevent_user_id_change_stakeholders ON public.stakeholders;
DROP TRIGGER IF EXISTS trg_stakeholders_prevent_uid_change ON public.stakeholders;

-- Medido de novo em 2026-12-08: a limpeza acima era parcial. Restavam 22
-- gatilhos duplicados em 15 tabelas, inclusive `increment_version` 2x em
-- `companies` E em `deals` -- ou seja, o efeito principal do N-T continuava
-- acontecendo (todas as 5 empresas estavam com `version` par, o que confirma a
-- soma dupla). Aqui a regra e por (tabela, funcao): fica UM gatilho de cada
-- funcao por tabela. O que fica e o de nome mais descritivo; o que sai e o
-- repetido. Antes dos DROPs, cada par foi conferido no catalogo com
-- pg_get_triggerdef: nenhum par tem evento, coluna ou condicao diferente -- e a
-- mesma funcao, no mesmo momento, no mesmo evento. Nenhuma regra de negocio se
-- perde, so a execucao dupla.

-- companies: increment_version 2x (version pulava de 2 em 2 e a trava
-- otimista de EditCompanyDialog falhava), notify_on_enrichment 2x (duas
-- notificacoes iguais por empresa enriquecida), validate_ipc_score,
-- update_updated_at_column e prevent_user_id_change (custo x2/x3 por UPDATE).
DROP TRIGGER IF EXISTS tr_companies_version             ON public.companies;
DROP TRIGGER IF EXISTS trg_notify_enrichment            ON public.companies;
DROP TRIGGER IF EXISTS trg_companies_validate_ipc       ON public.companies;
DROP TRIGGER IF EXISTS update_companies_updated_at      ON public.companies;
DROP TRIGGER IF EXISTS trg_companies_prevent_uid_change ON public.companies;

-- deals: increment_version 2x.
DROP TRIGGER IF EXISTS tr_deals_version ON public.deals;

-- Fica o do UPDATE; o de INSERT e outra porta da mesma regra (negocio que ja
-- nasce em etapa de perda) e continua.
DROP TRIGGER IF EXISTS trg_deals_b_exige_motivo_perda ON public.deals;

-- update_updated_at_column: uma escrita em `updated_at`, nao uma regra.
DROP TRIGGER IF EXISTS update_profiles_updated_at               ON public.profiles;
DROP TRIGGER IF EXISTS update_stakeholders_updated_at           ON public.stakeholders;
DROP TRIGGER IF EXISTS update_auth_rate_limits_updated_at       ON public.auth_rate_limits;
DROP TRIGGER IF EXISTS update_ipc_config_updated_at             ON public.ipc_config;
DROP TRIGGER IF EXISTS update_lusha_contacts_updated_at         ON public.lusha_contacts;
DROP TRIGGER IF EXISTS update_lusha_search_sessions_updated_at  ON public.lusha_search_sessions;
DROP TRIGGER IF EXISTS update_scrape_jobs_updated_at            ON public.scrape_jobs;
DROP TRIGGER IF EXISTS update_workflows_updated_at              ON public.workflows;

-- prevent_user_id_change: protecao contra troca de dono, tambem uma so vez.
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_campaigns      ON public.campaigns;
DROP TRIGGER IF EXISTS trg_campaigns_prevent_uid_change          ON public.campaigns;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_stakeholders   ON public.stakeholders;
DROP TRIGGER IF EXISTS trg_stakeholders_prevent_uid_change       ON public.stakeholders;
DROP TRIGGER IF EXISTS trg_notifications_prevent_uid_change      ON public.notifications;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_notifications  ON public.notifications;
DROP TRIGGER IF EXISTS trg_scrape_jobs_prevent_uid_change        ON public.scrape_jobs;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_scrape_jobs    ON public.scrape_jobs;
DROP TRIGGER IF EXISTS trg_workflows_prevent_uid_change          ON public.workflows;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_workflows      ON public.workflows;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_companies      ON public.companies;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_intent_signals ON public.intent_signals;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_ipc_config     ON public.ipc_config;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_scrape_results ON public.scrape_results;
DROP TRIGGER IF EXISTS trg_prevent_user_id_change_workflow_runs  ON public.workflow_runs;

-- notify_on_workflow_complete 2x: cada execucao concluida ou que falha gerava
-- DUAS notificacoes iguais na tela do usuario.
DROP TRIGGER IF EXISTS trg_workflow_runs_notify ON public.workflow_runs;

-- ---------- N-R: telemetria de plataforma aberta a qualquer conta ----------
-- sla_snapshots, circuit_breaker_snapshots e qa_test_runs nao tem
-- organization_id nem user_id: o dado e da instalacao, nao do cliente. A policy
-- era USING (true) para authenticated, e /monitoring (App.tsx:225) so exige
-- login -- qualquer pessoa de qualquer organizacao lia os 32.968 snapshots de
-- circuit breaker, nomes de servico e estado de falha da plataforma.
-- Passa a exigir o papel admin, que e o mesmo criterio das demais funcoes de
-- operacao (capture_dlq_health_snapshots ja faz exatamente esta checagem).
DROP POLICY IF EXISTS "Snapshots visíveis a autenticados" ON public.circuit_breaker_snapshots;
DROP POLICY IF EXISTS qa_runs_read_authenticated         ON public.qa_test_runs;
DROP POLICY IF EXISTS sla_snapshots_auth_select          ON public.sla_snapshots;

CREATE POLICY circuit_breaker_snapshots_admin_select ON public.circuit_breaker_snapshots
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY qa_test_runs_admin_select ON public.qa_test_runs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY sla_snapshots_admin_select ON public.sla_snapshots
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
