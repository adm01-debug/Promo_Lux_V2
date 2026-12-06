-- =============================================================================
-- Conserta a regressao que a 20261204180000 (#434) introduziu em producao
-- =============================================================================
-- O que a #434 fez certo: fechou anon nas 29 funcoes de gatilho. O que quebrou:
-- o REVOKE usou a lista `FROM PUBLIC, anon`. `PUBLIC` e a fonte do EXECUTE
-- que `anon` e `authenticated` herdam de toda funcao nova, entao revogar de
-- PUBLIC leva junto as duas roles -- inclusive onde havia GRANT explicito para
-- elas. Resultado medido em producao (pttzwlbidamibjssqiqb, 2026-12-04):
--
--   * get_public_status() / get_public_uptime(int)  -> permission denied
--     A rota publica `/status` responde erro; qualquer visitante sem login ve
--     a pagina quebrada (src/hooks/useStatusPage.ts).
--   * get_survey_by_token(text) / submit_survey_response(text,int,text)
--     -> permission denied
--     Pesquisa de satisfacao por link nao abre e nao aceita resposta
--     (src/hooks/useSatisfaction.ts).
--   * 17 funcoes ficaram executaveis APENAS pelo dono: service_role perdeu
--     EXECUTE em _dsar_pseudonymize, _pii_redact_jsonb, lixeira_exige_admin,
--     lixeira_tabela_permitida, log_audit_event_safe, seed_role_permissions,
--     entre outras. Sao os caminhos de LGPD, lixeira e auditoria usados pela
--     automacao -- falham em silencio com "permission denied".
--   * 6 funcoes de gatilho (require_lost_reason_on_loss, set_deal_closed_at,
--     validate_deal_stage_transition, ...) tambem perderam authenticated.
--
-- O replay (banco efemero da CI) NAO reproduzia porque as migrations
-- 20260514211421 e 20260713105447 -- que a #434 pressupunha aplicadas -- estao no
-- arquivo mas nunca rodaram em producao (o `supabase_migrations` registra as
-- duas, mas o efeito delas nao esta no catalogo). Foi por isso que o replay
-- mostrava 71 funcoes com anon e producao 0: realidades diferentes.
--
-- Correcao (idempotente, segura para reaplicar):
--   1. Default de funcoes novas em public: sem PUBLIC e sem anon, com service_role.
--      Revogar `anon` do default e o que sustenta a postura no tempo; PUBLIC sai
--      junto para nao reabrir pela heranca.
--   2. Devolve anon somente nas 4 RPCs publicas por desenho (status page e
--      pesquisa por token), com `authenticated` no mesmo grant.
--   3. Devolve service_role em toda funcao de public que perdeu o privilegio,
--      sem tocar em anon nem em authenticated.
--
-- Nada aqui concede anon a funcao de gatilho ou interna: a lista de abertura e
-- fechada e o guard scripts/check-function-grants.sh confere as duas direcoes.
-- =============================================================================

-- 1) Default para funcoes criadas depois desta migration.
--    `authenticated` sai junto de PUBLIC e anon: medido no replay (PG 17.11), com
--    apenas `REVOKE ... FROM PUBLIC, anon` a funcao nova ainda nascia com
--    acl {=X, postgres, authenticated, service_role} e anon executava pelo PUBLIC.
--    Toda funcao que o app precisa para usuario logado ja recebe GRANT explicito
--    em `authenticated` na propria migration que a cria.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO service_role;

-- 2) RPCs publicas por desenho. `anon` precisa delas; `authenticated` tambem,
--    para a tela funcionar quando o usuario esta logado (staff abrindo o link).
GRANT EXECUTE ON FUNCTION public.get_public_status() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_uptime(integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_survey_by_token(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_survey_response(text, integer, text) TO anon, authenticated;


-- 3) service_role volta a executar tudo em public. A service role e o backend
--    confiavel (edge functions e cron); sem este passo, exclusao de conta,
--    apagamento de dado pessoal e lixeira respondem "sem permissao".
DO $$
DECLARE
  f record;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND NOT has_function_privilege('service_role', p.oid, 'EXECUTE')
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f.sig);
  END LOOP;
END $$;

COMMENT ON FUNCTION public.get_public_status() IS
  'Status page publica. Executavel por anon por desenho: rota /status sem login.';
COMMENT ON FUNCTION public.get_survey_by_token(text) IS
  'Pesquisa de satisfacao por link. Executavel por anon por desenho: token e a credencial.';
-- 4) Alinha o catalogo ao que producao realmente tem.
--    A 20260514211421 e a 20260713105447 estao registradas em
--    supabase_migrations.schema_migrations mas o efeito delas nunca chegou em
--    producao (medido em 2026-12-04: nenhuma funcao public tem anon por ACL
--    explicita, e as 29 gatilho da #434 nao tinham EXECUTE para anon). Aplicar o
--    revoke em bloco aqui leva o replay ao mesmo ponto de partida da producao,
--    sem depender de migration antiga que ficou so no arquivo.
--    uthenticated precisa sair aqui tambem: em producao o unico caminho de
--    EXECUTE de anon/authenticated era a heranca de PUBLIC, entao revogar so de
--    PUBLIC e anon deixava as 29 gatilho da #434 abertas para o usuario logado
--    (medido no replay: authenticated=178 contra 150 em producao).
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Reescreve a abertura das 4 RPCs publicas: o revoke em bloco acima passou por
-- elas (PUBLIC e a origem do privilegio de anon).
GRANT EXECUTE ON FUNCTION public.get_public_status() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_uptime(integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_survey_by_token(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_survey_response(text, integer, text) TO anon, authenticated;

-- 5) Restabelece authenticated onde producao tem e o replay nao.
--    O revoke em bloco do item 4 tira de authenticated tanto quanto tira de
--    anon, porque authenticated tambem herda de PUBLIC. Os nomes abaixo sao
--    exatamente has_function_privilege('authenticated', ...) = true em producao
--    em 2026-12-04. Sem eles o app perde log de auditoria, contagem de
--    violacao, politica de particao e snapshot de saude -- regressao igual a
--    da #434.
GRANT EXECUTE ON FUNCTION public._utc_month_start() TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_org_invite(_token text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_mfa_policy() TO authenticated;
GRANT EXECUTE ON FUNCTION public.api_latency_percentiles(_path text, _hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.api_latency_stats(_hours integer, _limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.api_latency_trend(_hours integer, _bucket_minutes integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_retry_advisory(_advisory_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_sla_recommendation(p_queue_kind text, p_hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.audit_log_facets(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.campaign_ab_stats(_campaign_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access(_org_id uuid, _user_id uuid, _resource text, _action text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_account_deletion() TO authenticated;
GRANT EXECUTE ON FUNCTION public.capture_api_latency_snapshots(_hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.capture_circuit_breaker_snapshots() TO authenticated;
GRANT EXECUTE ON FUNCTION public.capture_db_health_snapshot() TO authenticated;
GRANT EXECUTE ON FUNCTION public.capture_dlq_health_snapshots() TO authenticated;
GRANT EXECUTE ON FUNCTION public.capture_sla_snapshot(p_hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.capture_web_dlq_health_snapshots() TO authenticated;
GRANT EXECUTE ON FUNCTION public.circuit_breaker_settings_touch() TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_idempotency_keys() TO authenticated;
GRANT EXECUTE ON FUNCTION public.company_analytics_summary(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.company_growth_trend(_org_id uuid, _months integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.company_ipc_distribution(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.company_sector_distribution(_org_id uuid, _limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.company_source_distribution(_org_id uuid, _limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.compute_deal_prediction(_deal_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.compute_lead_score(_stakeholder_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.compute_sla_backoff(p_sla_seconds integer, p_attempt integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.count_audit_logs(_org_id uuid, _from timestamp with time zone, _to timestamp with time zone, _action text, _table_name text, _actor_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.count_recent_org_violations(_window_minutes integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_default_deal_stages(_user_id uuid) TO authenticated;
-- Nesta altura do historico so existe a versao de SETE parametros; a de nove
-- (com handles e urls de scraping) nasce depois, na 20261206230000, e e la que
-- recebe o proprio REVOKE/GRANT. Escrita aqui com a assinatura de nove, a
-- instrucao falha com "function does not exist" e derruba o replay inteiro.
GRANT EXECUTE ON FUNCTION public.create_dsar_request(uuid, text, text, text, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_request_ip() TO authenticated;
GRANT EXECUTE ON FUNCTION public.default_org_for_current_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.default_role_permissions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.default_sla_seconds(_queue_kind text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dismiss_next_best_action(_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dismiss_retry_advisory(_advisory_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dlq_health_metrics() TO authenticated;
GRANT EXECUTE ON FUNCTION public.dlq_health_trend(_hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dlq_top_reasons(_limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dsar_sla_alerts(_org_id uuid, _within_days integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dsar_token(_value text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.duplicate_email_template(_template_id uuid, _name text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_scrape_task(_scrape_job_id uuid, _source text, _payload jsonb, _max_attempts integer, _priority integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.enrichment_funnel_counts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.erase_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid, _reason text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_api_latency_alerts(_p95_critical_ms integer, _consecutive integer, _cooldown_hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_circuit_breaker_alerts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_dlq_alerts(_pending_critical integer, _consecutive integer, _cooldown_hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_partition_policies() TO authenticated;
GRANT EXECUTE ON FUNCTION public.export_audit_logs(_org_id uuid, _from timestamp with time zone, _to timestamp with time zone, _action text, _table_name text, _actor_id uuid, _after_created_at timestamp with time zone, _after_id uuid, _limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.export_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_lusha_contact_cache_lookup(p_linkedin_url text, p_organization_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_lux_cache_gate(p_linkedin_url text, p_organization_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_mark_contact_rechecked(p_id uuid, p_enrichment_status text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_web_scrape_regression_check(_threshold numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_dsar_request(_org_id uuid, _request_id uuid, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_scim_token(p_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats(p_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_hubspot_api_key(p_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_ip_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_uptime(_days integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_survey_by_token(_token text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_organization() TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_updated_at() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission(_org_id uuid, _user_id uuid, _resource text, _action text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(_user_id uuid, _role app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_version() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ip_blocked_org(_user_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ip_in_cidr(_ip text, _cidr text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ipc_qualified_threshold() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_ip_allowed(_org_id uuid, _ip text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_org_member(_org_id uuid, _user_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_places_api_new_enabled() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_service_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_dsar_requests(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_sessions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_next_best_actions(_org_id uuid, _limit integer, _include_dismissed boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_pii_rules(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lixeira_excluir_definitivo(_org_id uuid, _tabela text, _id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lixeira_listar(_org_id uuid, _tabela text, _coluna_rotulo text, _limite integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lixeira_restaurar(_org_id uuid, _tabela text, _id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_audit_event() TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_automation_event(_organization_id uuid, _phase text, _status text, _level text, _message text, _failure_reason text, _error_detail text, _source text, _workflow_id uuid, _run_id uuid, _scrape_job_id uuid, _queue_task_id uuid, _step_name text, _step_index integer, _http_status integer, _transient boolean, _duration_ms integer, _attempt integer, _max_attempts integer, _correlation_id uuid, _worker_id text, _metadata jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_deal_stage_change() TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_queue_sla_change() TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_email_template_used(_template_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_account_deletion_request() TO authenticated;
GRANT EXECUTE ON FUNCTION public.nba_recommend(_days_since integer, _win_prob integer, _has_email boolean, _has_phone boolean, _has_linkedin boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.normalize_suppression_email() TO authenticated;
GRANT EXECUTE ON FUNCTION public.notify_on_enrichment() TO authenticated;
GRANT EXECUTE ON FUNCTION public.notify_on_workflow_complete() TO authenticated;
GRANT EXECUTE ON FUNCTION public.org_credit_budget_status(_org_id uuid, _provider text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pg_catalog_rls_tables() TO authenticated;
GRANT EXECUTE ON FUNCTION public.pg_columns_for_insert(_table_name text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pg_net_health(_window_hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pg_net_watchdog_should_notify(_admin_id uuid, _cooldown_minutes integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pii_active_rules(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pii_apply_category(_value text, _category text, _action text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pii_hash(_value text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pii_redact_jsonb(_org_id uuid, _data jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pii_redact_text(_org_id uuid, _value text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pii_regex(_category text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pii_scan(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.prevent_user_id_change() TO authenticated;
GRANT EXECUTE ON FUNCTION public.purge_dead_letter(_replayed_retention_days integer, _stale_retention_days integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.read_audit_logs_safe(_org_id uuid, _limit integer, _offset integer, _action text, _tables text[], _from timestamp with time zone, _to timestamp with time zone) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_org_violation(_expected_org uuid, _payload jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_deal_prediction(_deal_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_lead_score(_stakeholder_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_next_best_actions(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_org_scores(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.replay_dead_letter(_dlq_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.replay_dead_letter_batch(_organization_id uuid, _limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.replay_web_dead_letter_batch(_organization_id uuid, _limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_account_deletion(_confirmation text, _reason text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reset_circuit_breaker(_service_name text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_my_session(_session_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_other_sessions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.rollback_retry_advisory(_advisory_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.scrape_jobs_set_config_hash() TO authenticated;
GRANT EXECUTE ON FUNCTION public.seed_default_lost_reasons(_org_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_org_credit_budget(_org_id uuid, _monthly_credit_limit integer, _provider text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_pii_rule(_org_id uuid, _category text, _action text, _enabled boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_places_api_new_flag(_enabled boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_require_admin_mfa_flag(_enabled boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sla_autotune_blocked_streaks() TO authenticated;
GRANT EXECUTE ON FUNCTION public.sla_compliance_stats(p_hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sla_deadline(_created_at timestamp with time zone, _sla_seconds integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sla_recommendations(p_hours integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.source_quality_report(p_start timestamp with time zone, p_end timestamp with time zone, p_bucket text, p_queue text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_survey_response(_token text, _score integer, _comment text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_suppression_from_recipient() TO authenticated;
GRANT EXECUTE ON FUNCTION public.system_recovery_health() TO authenticated;
GRANT EXECUTE ON FUNCTION public.touch_api_key(_key_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.touch_last_known_ip() TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_automation_steps_updated_at() TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_updated_at_column() TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_api_latency_alert_settings() TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_company_rating() TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_dlq_alert_settings() TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_ipc_score() TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_api_key(_key_hash text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.web_dlq_health_metrics() TO authenticated;

-- 6) Postura de producao para o que producao NAO permite: as demais funcoes de
--    public ficam so para service_role e para o dono.

-- 7) As 4 RPCs publicas voltam a valer para os dois papeis.
GRANT EXECUTE ON FUNCTION public.get_public_status() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_uptime(integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_survey_by_token(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_survey_response(text, integer, text) TO anon, authenticated;

-- 8) Prova em CI: nenhuma funcao de public pode nascer fora deste contrato.
--    O guard scripts/check-function-grants.sh compara com a baseline; aqui o
--    proprio replay falha fechado se sobrou EXECUTE para anon fora das 4 RPCs.
DO $$
DECLARE
  v_extra text;
BEGIN
  SELECT string_agg(p.proname, ', ' ORDER BY p.proname) INTO v_extra
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND has_function_privilege('anon', p.oid, 'EXECUTE')
    AND p.proname NOT IN ('get_public_status','get_public_uptime','get_survey_by_token','submit_survey_response');
  IF v_extra IS NOT NULL THEN
    RAISE EXCEPTION 'Funcao de public executavel por anon fora do desenho: %', v_extra;
  END IF;
END $$;
