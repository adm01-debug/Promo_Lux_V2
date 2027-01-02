# Grants


Roles da API: `anon` (sem login), `authenticated` (logado), `service_role` (bypass RLS). Grants de sistema (postgres, supabase_*) omitidos.

## Tabelas e views

| objeto | role | privilégios |
|---|---|---|
| public.account_deletion_requests | authenticated | SELECT |
| public.account_deletion_requests | ci_guards_ro | SELECT |
| public.account_deletion_requests | mcp_leitor | SELECT |
| public.account_deletion_requests | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.agent_chat_messages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.agent_chat_messages | ci_guards_ro | SELECT |
| public.agent_chat_messages | mcp_leitor | SELECT |
| public.agent_chat_messages | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_keys | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_keys | ci_guards_ro | SELECT |
| public.api_keys | mcp_leitor | SELECT |
| public.api_keys | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_alert_history | ci_guards_ro | SELECT |
| public.api_latency_alert_history | mcp_leitor | SELECT |
| public.api_latency_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_alert_settings | ci_guards_ro | SELECT |
| public.api_latency_alert_settings | mcp_leitor | SELECT |
| public.api_latency_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_snapshots | ci_guards_ro | SELECT |
| public.api_latency_snapshots | mcp_leitor | SELECT |
| public.api_latency_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_org_rate_limits | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_org_rate_limits | ci_guards_ro | SELECT |
| public.api_org_rate_limits | mcp_leitor | SELECT |
| public.api_org_rate_limits | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.api_rate_limits | authenticated | SELECT |
| public.api_rate_limits | ci_guards_ro | SELECT |
| public.api_rate_limits | mcp_leitor | SELECT |
| public.api_rate_limits | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.api_request_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_request_logs | ci_guards_ro | SELECT |
| public.api_request_logs | mcp_leitor | SELECT |
| public.api_request_logs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.apollo_rate_state | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.apollo_rate_state | ci_guards_ro | SELECT |
| public.apollo_rate_state | mcp_leitor | SELECT |
| public.apollo_rate_state | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.apollo_search_cache | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.apollo_search_cache | ci_guards_ro | SELECT |
| public.apollo_search_cache | mcp_leitor | SELECT |
| public.apollo_search_cache | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.arquivo_de_comandos | ci_guards_ro | SELECT |
| public.arquivo_de_comandos | mcp_leitor | SELECT |
| public.arquivo_de_comandos | service_role | SELECT |
| public.arquivo_de_linhas | ci_guards_ro | SELECT |
| public.arquivo_de_linhas | mcp_leitor | SELECT |
| public.arquivo_de_linhas | service_role | SELECT |
| public.audit_log_stream_deliveries | authenticated | SELECT |
| public.audit_log_stream_deliveries | ci_guards_ro | SELECT |
| public.audit_log_stream_deliveries | mcp_leitor | SELECT |
| public.audit_log_stream_deliveries | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.audit_log_streams | authenticated | SELECT |
| public.audit_log_streams | ci_guards_ro | SELECT |
| public.audit_log_streams | mcp_leitor | SELECT |
| public.audit_log_streams | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.audit_logs | authenticated | INSERT, SELECT |
| public.audit_logs | ci_guards_ro | SELECT |
| public.audit_logs | mcp_leitor | SELECT |
| public.audit_logs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.auth_rate_limits | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.auth_rate_limits | ci_guards_ro | SELECT |
| public.auth_rate_limits | mcp_leitor | SELECT |
| public.auth_rate_limits | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.automation_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.automation_alerts | ci_guards_ro | SELECT |
| public.automation_alerts | mcp_leitor | SELECT |
| public.automation_alerts | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.automation_execution_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.automation_execution_logs | ci_guards_ro | SELECT |
| public.automation_execution_logs | mcp_leitor | SELECT |
| public.automation_execution_logs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.automation_steps | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.automation_steps | ci_guards_ro | SELECT |
| public.automation_steps | mcp_leitor | SELECT |
| public.automation_steps | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.bi_embed_tokens | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.bi_embed_tokens | ci_guards_ro | SELECT |
| public.bi_embed_tokens | mcp_leitor | SELECT |
| public.bi_embed_tokens | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.bulk_imports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.bulk_imports | ci_guards_ro | SELECT |
| public.bulk_imports | mcp_leitor | SELECT |
| public.bulk_imports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.campaign_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_events | ci_guards_ro | SELECT |
| public.campaign_events | mcp_leitor | SELECT |
| public.campaign_events | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_meetings | authenticated | SELECT |
| public.campaign_meetings | ci_guards_ro | SELECT |
| public.campaign_meetings | mcp_leitor | SELECT |
| public.campaign_meetings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.campaign_messages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_messages | ci_guards_ro | SELECT |
| public.campaign_messages | mcp_leitor | SELECT |
| public.campaign_messages | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_recipients | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_recipients | ci_guards_ro | SELECT |
| public.campaign_recipients | mcp_leitor | SELECT |
| public.campaign_recipients | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_replies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_replies | ci_guards_ro | SELECT |
| public.campaign_replies | mcp_leitor | SELECT |
| public.campaign_replies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_warmup_state | authenticated | SELECT |
| public.campaign_warmup_state | ci_guards_ro | SELECT |
| public.campaign_warmup_state | mcp_leitor | SELECT |
| public.campaign_warmup_state | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.campaigns | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaigns | ci_guards_ro | SELECT |
| public.campaigns | mcp_leitor | SELECT |
| public.campaigns | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.changelog_entries | authenticated | SELECT |
| public.changelog_entries | ci_guards_ro | SELECT |
| public.changelog_entries | mcp_leitor | SELECT |
| public.changelog_entries | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.circuit_breaker_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_alert_history | ci_guards_ro | SELECT |
| public.circuit_breaker_alert_history | mcp_leitor | SELECT |
| public.circuit_breaker_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_alert_settings | ci_guards_ro | SELECT |
| public.circuit_breaker_alert_settings | mcp_leitor | SELECT |
| public.circuit_breaker_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_snapshots | authenticated | SELECT |
| public.circuit_breaker_snapshots | ci_guards_ro | SELECT |
| public.circuit_breaker_snapshots | mcp_leitor | SELECT |
| public.circuit_breaker_snapshots | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.circuit_breakers | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breakers | ci_guards_ro | SELECT |
| public.circuit_breakers | mcp_leitor | SELECT |
| public.circuit_breakers | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.client_error_reports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.client_error_reports | ci_guards_ro | SELECT |
| public.client_error_reports | mcp_leitor | SELECT |
| public.client_error_reports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cnpj_enrich_cache | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_cache | ci_guards_ro | SELECT |
| public.cnpj_enrich_cache | mcp_leitor | SELECT |
| public.cnpj_enrich_cache | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_queue | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_queue | ci_guards_ro | SELECT |
| public.cnpj_enrich_queue | mcp_leitor | SELECT |
| public.cnpj_enrich_queue | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_rate_state | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_rate_state | ci_guards_ro | SELECT |
| public.cnpj_enrich_rate_state | mcp_leitor | SELECT |
| public.cnpj_enrich_rate_state | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.companies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.companies | ci_guards_ro | SELECT |
| public.companies | mcp_leitor | SELECT |
| public.companies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.company_lifecycle_history | authenticated | SELECT |
| public.company_lifecycle_history | ci_guards_ro | SELECT |
| public.company_lifecycle_history | mcp_leitor | SELECT |
| public.company_lifecycle_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.company_reviews | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.company_reviews | ci_guards_ro | SELECT |
| public.company_reviews | mcp_leitor | SELECT |
| public.company_reviews | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.company_score_history | authenticated | SELECT |
| public.company_score_history | ci_guards_ro | SELECT |
| public.company_score_history | mcp_leitor | SELECT |
| public.company_score_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.consent_records | authenticated | INSERT, SELECT |
| public.consent_records | ci_guards_ro | SELECT |
| public.consent_records | mcp_leitor | SELECT |
| public.consent_records | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.consentimento_atual | authenticated | SELECT |
| public.consentimento_atual | ci_guards_ro | SELECT |
| public.consentimento_atual | mcp_leitor | SELECT |
| public.cron_http_archive | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cron_http_archive | ci_guards_ro | SELECT |
| public.cron_http_archive | mcp_leitor | SELECT |
| public.cron_http_archive | service_role | SELECT |
| public.cron_http_pedidos | ci_guards_ro | SELECT |
| public.cron_http_pedidos | mcp_leitor | SELECT |
| public.cron_http_pedidos | service_role | DELETE, INSERT, SELECT |
| public.cron_job_esperado | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cron_job_esperado | ci_guards_ro | SELECT |
| public.cron_job_esperado | mcp_leitor | SELECT |
| public.cron_job_esperado | service_role | SELECT |
| public.dashboard_layouts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dashboard_layouts | ci_guards_ro | SELECT |
| public.dashboard_layouts | mcp_leitor | SELECT |
| public.dashboard_layouts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.data_subject_requests | authenticated | INSERT, SELECT, UPDATE |
| public.data_subject_requests | ci_guards_ro | SELECT |
| public.data_subject_requests | mcp_leitor | SELECT |
| public.db_health_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.db_health_snapshots | ci_guards_ro | SELECT |
| public.db_health_snapshots | mcp_leitor | SELECT |
| public.db_health_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.deal_activities | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_activities | ci_guards_ro | SELECT |
| public.deal_activities | mcp_leitor | SELECT |
| public.deal_activities | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.deal_lost_reason_stats | authenticated | SELECT |
| public.deal_lost_reason_stats | ci_guards_ro | SELECT |
| public.deal_lost_reason_stats | mcp_leitor | SELECT |
| public.deal_lost_reason_stats | service_role | SELECT |
| public.deal_lost_reasons | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_lost_reasons | ci_guards_ro | SELECT |
| public.deal_lost_reasons | mcp_leitor | SELECT |
| public.deal_lost_reasons | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_predictions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_predictions | ci_guards_ro | SELECT |
| public.deal_predictions | mcp_leitor | SELECT |
| public.deal_predictions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_stages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_stages | ci_guards_ro | SELECT |
| public.deal_stages | mcp_leitor | SELECT |
| public.deal_stages | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.deal_task_calendar_links | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_task_calendar_links | ci_guards_ro | SELECT |
| public.deal_task_calendar_links | mcp_leitor | SELECT |
| public.deal_task_calendar_links | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_tasks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_tasks | ci_guards_ro | SELECT |
| public.deal_tasks | mcp_leitor | SELECT |
| public.deal_tasks | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.deals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deals | ci_guards_ro | SELECT |
| public.deals | mcp_leitor | SELECT |
| public.deals | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_alert_history | ci_guards_ro | SELECT |
| public.dlq_alert_history | mcp_leitor | SELECT |
| public.dlq_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_alert_settings | ci_guards_ro | SELECT |
| public.dlq_alert_settings | mcp_leitor | SELECT |
| public.dlq_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_health_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_health_snapshots | ci_guards_ro | SELECT |
| public.dlq_health_snapshots | mcp_leitor | SELECT |
| public.dlq_health_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.email_accounts | authenticated | DELETE |
| public.email_accounts | ci_guards_ro | SELECT |
| public.email_accounts | mcp_leitor | SELECT |
| public.email_accounts | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.email_suppressions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_suppressions | ci_guards_ro | SELECT |
| public.email_suppressions | mcp_leitor | SELECT |
| public.email_suppressions | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.email_sync_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_sync_log | ci_guards_ro | SELECT |
| public.email_sync_log | mcp_leitor | SELECT |
| public.email_sync_log | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.email_template_stats | authenticated | SELECT |
| public.email_template_stats | ci_guards_ro | SELECT |
| public.email_template_stats | mcp_leitor | SELECT |
| public.email_template_stats | service_role | SELECT |
| public.email_templates | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_templates | ci_guards_ro | SELECT |
| public.email_templates | mcp_leitor | SELECT |
| public.email_templates | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.enrichment_provider_pricing | authenticated | SELECT |
| public.enrichment_provider_pricing | ci_guards_ro | SELECT |
| public.enrichment_provider_pricing | mcp_leitor | SELECT |
| public.enrichment_provider_pricing | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.enrichment_provider_runs | authenticated | SELECT |
| public.enrichment_provider_runs | ci_guards_ro | SELECT |
| public.enrichment_provider_runs | mcp_leitor | SELECT |
| public.enrichment_provider_runs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.feature_flags | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.feature_flags | ci_guards_ro | SELECT |
| public.feature_flags | mcp_leitor | SELECT |
| public.feature_flags | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.health_checks | authenticated | SELECT |
| public.health_checks | ci_guards_ro | SELECT |
| public.health_checks | mcp_leitor | SELECT |
| public.health_checks | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.idempotency_keys | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.idempotency_keys | ci_guards_ro | SELECT |
| public.idempotency_keys | mcp_leitor | SELECT |
| public.idempotency_keys | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.incidents | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.incidents | ci_guards_ro | SELECT |
| public.incidents | mcp_leitor | SELECT |
| public.incidents | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.indicadores_360_chaves | ci_guards_ro | SELECT |
| public.indicadores_360_chaves | mcp_leitor | SELECT |
| public.indicadores_360_chaves | service_role | SELECT |
| public.instagram_scrape_dead_letter | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_dead_letter | ci_guards_ro | SELECT |
| public.instagram_scrape_dead_letter | mcp_leitor | SELECT |
| public.instagram_scrape_dead_letter | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_queue | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_queue | ci_guards_ro | SELECT |
| public.instagram_scrape_queue | mcp_leitor | SELECT |
| public.instagram_scrape_queue | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_results | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_results | ci_guards_ro | SELECT |
| public.instagram_scrape_results | mcp_leitor | SELECT |
| public.instagram_scrape_results | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.intent_signals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.intent_signals | ci_guards_ro | SELECT |
| public.intent_signals | mcp_leitor | SELECT |
| public.intent_signals | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.ip_allowlist | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ip_allowlist | ci_guards_ro | SELECT |
| public.ip_allowlist | mcp_leitor | SELECT |
| public.ip_allowlist | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.ipc_config | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ipc_config | ci_guards_ro | SELECT |
| public.ipc_config | mcp_leitor | SELECT |
| public.ipc_config | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.job_exports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.job_exports | ci_guards_ro | SELECT |
| public.job_exports | mcp_leitor | SELECT |
| public.job_exports | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.lead_score_models | authenticated | SELECT |
| public.lead_score_models | ci_guards_ro | SELECT |
| public.lead_score_models | mcp_leitor | SELECT |
| public.lead_score_models | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_scores | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_scores | ci_guards_ro | SELECT |
| public.lead_scores | mcp_leitor | SELECT |
| public.lead_scores | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.login_attempts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.login_attempts | ci_guards_ro | SELECT |
| public.login_attempts | mcp_leitor | SELECT |
| public.login_attempts | service_role | SELECT |
| public.lusha_contacts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_contacts | ci_guards_ro | SELECT |
| public.lusha_contacts | mcp_leitor | SELECT |
| public.lusha_contacts | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_credit_usage_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_credit_usage_log | ci_guards_ro | SELECT |
| public.lusha_credit_usage_log | mcp_leitor | SELECT |
| public.lusha_credit_usage_log | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_dm_search_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_dm_search_history | ci_guards_ro | SELECT |
| public.lusha_dm_search_history | mcp_leitor | SELECT |
| public.lusha_dm_search_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_search_sessions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_search_sessions | ci_guards_ro | SELECT |
| public.lusha_search_sessions | mcp_leitor | SELECT |
| public.lusha_search_sessions | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.message_channels | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.message_channels | ci_guards_ro | SELECT |
| public.message_channels | mcp_leitor | SELECT |
| public.message_channels | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.message_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.message_logs | ci_guards_ro | SELECT |
| public.message_logs | mcp_leitor | SELECT |
| public.message_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.mirror_carriers | authenticated | SELECT |
| public.mirror_carriers | ci_guards_ro | SELECT |
| public.mirror_carriers | mcp_leitor | SELECT |
| public.mirror_carriers | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.mirror_contacts | authenticated | SELECT |
| public.mirror_contacts | ci_guards_ro | SELECT |
| public.mirror_contacts | mcp_leitor | SELECT |
| public.mirror_contacts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.mirror_employees | authenticated | SELECT |
| public.mirror_employees | ci_guards_ro | SELECT |
| public.mirror_employees | mcp_leitor | SELECT |
| public.mirror_employees | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.mirror_origins | authenticated | SELECT |
| public.mirror_origins | ci_guards_ro | SELECT |
| public.mirror_origins | mcp_leitor | SELECT |
| public.mirror_origins | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.mirror_suppliers | authenticated | SELECT |
| public.mirror_suppliers | ci_guards_ro | SELECT |
| public.mirror_suppliers | mcp_leitor | SELECT |
| public.mirror_suppliers | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.next_best_actions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.next_best_actions | ci_guards_ro | SELECT |
| public.next_best_actions | mcp_leitor | SELECT |
| public.next_best_actions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.notifications | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.notifications | ci_guards_ro | SELECT |
| public.notifications | mcp_leitor | SELECT |
| public.notifications | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.oauth_sandbox_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.oauth_sandbox_snapshots | ci_guards_ro | SELECT |
| public.oauth_sandbox_snapshots | mcp_leitor | SELECT |
| public.oauth_sandbox_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.oauth_state_nonces | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.oauth_state_nonces | ci_guards_ro | SELECT |
| public.oauth_state_nonces | mcp_leitor | SELECT |
| public.oauth_state_nonces | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.oracle_rate_limits | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.oracle_rate_limits | ci_guards_ro | SELECT |
| public.oracle_rate_limits | mcp_leitor | SELECT |
| public.oracle_rate_limits | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.oracle_v2_health | ci_guards_ro | SELECT |
| public.oracle_v2_health | mcp_leitor | SELECT |
| public.org_credit_budgets | authenticated | SELECT |
| public.org_credit_budgets | ci_guards_ro | SELECT |
| public.org_credit_budgets | mcp_leitor | SELECT |
| public.org_credit_budgets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.org_function_rate_limits | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_function_rate_limits | ci_guards_ro | SELECT |
| public.org_function_rate_limits | mcp_leitor | SELECT |
| public.org_function_rate_limits | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.org_integrations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_integrations | ci_guards_ro | SELECT |
| public.org_integrations | mcp_leitor | SELECT |
| public.org_integrations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.org_leaderboard | authenticated | SELECT |
| public.org_leaderboard | ci_guards_ro | SELECT |
| public.org_leaderboard | mcp_leitor | SELECT |
| public.org_leaderboard | service_role | SELECT |
| public.org_proxies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_proxies | ci_guards_ro | SELECT |
| public.org_proxies | mcp_leitor | SELECT |
| public.org_proxies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.org_retry_policies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_retry_policies | ci_guards_ro | SELECT |
| public.org_retry_policies | mcp_leitor | SELECT |
| public.org_retry_policies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.org_scrape_rate_limits | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_scrape_rate_limits | ci_guards_ro | SELECT |
| public.org_scrape_rate_limits | mcp_leitor | SELECT |
| public.org_scrape_rate_limits | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.org_violation_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_violation_alert_settings | ci_guards_ro | SELECT |
| public.org_violation_alert_settings | mcp_leitor | SELECT |
| public.org_violation_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.org_violation_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_violation_alerts | ci_guards_ro | SELECT |
| public.org_violation_alerts | mcp_leitor | SELECT |
| public.org_violation_alerts | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.organization_invites | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.organization_invites | ci_guards_ro | SELECT |
| public.organization_invites | mcp_leitor | SELECT |
| public.organization_invites | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.organization_members | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.organization_members | ci_guards_ro | SELECT |
| public.organization_members | mcp_leitor | SELECT |
| public.organization_members | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.organizations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.organizations | ci_guards_ro | SELECT |
| public.organizations | mcp_leitor | SELECT |
| public.organizations | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.organizations_deleted_audit | ci_guards_ro | SELECT |
| public.organizations_deleted_audit | mcp_leitor | SELECT |
| public.organizations_deleted_audit | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.partition_advisories | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.partition_advisories | ci_guards_ro | SELECT |
| public.partition_advisories | mcp_leitor | SELECT |
| public.partition_advisories | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.partition_policies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.partition_policies | ci_guards_ro | SELECT |
| public.partition_policies | mcp_leitor | SELECT |
| public.partition_policies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.pg_net_health_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pg_net_health_snapshots | ci_guards_ro | SELECT |
| public.pg_net_health_snapshots | mcp_leitor | SELECT |
| public.pg_net_health_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.pii_redaction_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pii_redaction_rules | ci_guards_ro | SELECT |
| public.pii_redaction_rules | mcp_leitor | SELECT |
| public.places_api_usage | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.places_api_usage | ci_guards_ro | SELECT |
| public.places_api_usage | mcp_leitor | SELECT |
| public.places_api_usage | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.plans | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.plans | ci_guards_ro | SELECT |
| public.plans | mcp_leitor | SELECT |
| public.plans | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.profiles | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.profiles | ci_guards_ro | SELECT |
| public.profiles | mcp_leitor | SELECT |
| public.profiles | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.public_api_event_stream | authenticated | SELECT |
| public.public_api_event_stream | ci_guards_ro | SELECT |
| public.public_api_event_stream | mcp_leitor | SELECT |
| public.public_api_event_stream | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.push_subscriptions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.push_subscriptions | ci_guards_ro | SELECT |
| public.push_subscriptions | mcp_leitor | SELECT |
| public.push_subscriptions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.qa_ingest_tokens | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.qa_ingest_tokens | ci_guards_ro | SELECT |
| public.qa_ingest_tokens | mcp_leitor | SELECT |
| public.qa_ingest_tokens | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.qa_reaper_runs | authenticated | SELECT |
| public.qa_reaper_runs | ci_guards_ro | SELECT |
| public.qa_reaper_runs | mcp_leitor | SELECT |
| public.qa_reaper_runs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.qa_test_runs | authenticated | SELECT |
| public.qa_test_runs | ci_guards_ro | SELECT |
| public.qa_test_runs | mcp_leitor | SELECT |
| public.qa_test_runs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.queue_sla_defaults | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.queue_sla_defaults | ci_guards_ro | SELECT |
| public.queue_sla_defaults | mcp_leitor | SELECT |
| public.queue_sla_defaults | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.queue_sla_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.queue_sla_history | ci_guards_ro | SELECT |
| public.queue_sla_history | mcp_leitor | SELECT |
| public.queue_sla_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.reaper_alert_history | authenticated | SELECT |
| public.reaper_alert_history | ci_guards_ro | SELECT |
| public.reaper_alert_history | mcp_leitor | SELECT |
| public.reaper_alert_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.reaper_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.reaper_alert_settings | ci_guards_ro | SELECT |
| public.reaper_alert_settings | mcp_leitor | SELECT |
| public.reaper_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.retry_policy_advisories | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.retry_policy_advisories | ci_guards_ro | SELECT |
| public.retry_policy_advisories | mcp_leitor | SELECT |
| public.retry_policy_advisories | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.robots_cache | authenticated | SELECT |
| public.robots_cache | ci_guards_ro | SELECT |
| public.robots_cache | mcp_leitor | SELECT |
| public.robots_cache | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.role_permissions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.role_permissions | ci_guards_ro | SELECT |
| public.role_permissions | mcp_leitor | SELECT |
| public.role_permissions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_goal_progress | authenticated | SELECT |
| public.sales_goal_progress | ci_guards_ro | SELECT |
| public.sales_goal_progress | mcp_leitor | SELECT |
| public.sales_goal_progress | service_role | SELECT |
| public.sales_goals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sales_goals | ci_guards_ro | SELECT |
| public.sales_goals | mcp_leitor | SELECT |
| public.sales_goals | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_goals_detailed | authenticated | SELECT |
| public.sales_goals_detailed | ci_guards_ro | SELECT |
| public.sales_goals_detailed | mcp_leitor | SELECT |
| public.sales_goals_detailed | service_role | SELECT |
| public.satisfaction_responses | authenticated | DELETE, INSERT, SELECT |
| public.satisfaction_responses | ci_guards_ro | SELECT |
| public.satisfaction_responses | mcp_leitor | SELECT |
| public.satisfaction_responses | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.satisfaction_stats | authenticated | SELECT |
| public.satisfaction_stats | ci_guards_ro | SELECT |
| public.satisfaction_stats | mcp_leitor | SELECT |
| public.satisfaction_stats | service_role | SELECT |
| public.satisfaction_surveys | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.satisfaction_surveys | ci_guards_ro | SELECT |
| public.satisfaction_surveys | mcp_leitor | SELECT |
| public.satisfaction_surveys | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.scheduled_report_runs | authenticated | SELECT |
| public.scheduled_report_runs | ci_guards_ro | SELECT |
| public.scheduled_report_runs | mcp_leitor | SELECT |
| public.scheduled_report_runs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.scheduled_reports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scheduled_reports | ci_guards_ro | SELECT |
| public.scheduled_reports | mcp_leitor | SELECT |
| public.scheduled_reports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.scrape_dead_letter | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_dead_letter | ci_guards_ro | SELECT |
| public.scrape_dead_letter | mcp_leitor | SELECT |
| public.scrape_dead_letter | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_jobs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_jobs | ci_guards_ro | SELECT |
| public.scrape_jobs | mcp_leitor | SELECT |
| public.scrape_jobs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_queue | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_queue | ci_guards_ro | SELECT |
| public.scrape_queue | mcp_leitor | SELECT |
| public.scrape_queue | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_results | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_results | ci_guards_ro | SELECT |
| public.scrape_results | mcp_leitor | SELECT |
| public.scrape_results | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_worker_state | authenticated | SELECT |
| public.scrape_worker_state | ci_guards_ro | SELECT |
| public.scrape_worker_state | mcp_leitor | SELECT |
| public.scrape_worker_state | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sla_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sla_alert_history | ci_guards_ro | SELECT |
| public.sla_alert_history | mcp_leitor | SELECT |
| public.sla_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.sla_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sla_alert_settings | ci_guards_ro | SELECT |
| public.sla_alert_settings | mcp_leitor | SELECT |
| public.sla_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.sla_autotune_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sla_autotune_runs | ci_guards_ro | SELECT |
| public.sla_autotune_runs | mcp_leitor | SELECT |
| public.sla_autotune_runs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.sla_snapshots | authenticated | SELECT |
| public.sla_snapshots | ci_guards_ro | SELECT |
| public.sla_snapshots | mcp_leitor | SELECT |
| public.sla_snapshots | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.stakeholders | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.stakeholders | ci_guards_ro | SELECT |
| public.stakeholders | mcp_leitor | SELECT |
| public.stakeholders | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.team_members | authenticated | DELETE, INSERT, SELECT |
| public.team_members | ci_guards_ro | SELECT |
| public.team_members | mcp_leitor | SELECT |
| public.team_members | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.teams | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.teams | ci_guards_ro | SELECT |
| public.teams | mcp_leitor | SELECT |
| public.teams | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.user_roles | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.user_roles | ci_guards_ro | SELECT |
| public.user_roles | mcp_leitor | SELECT |
| public.user_roles | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.v_extensions_audit | ci_guards_ro | SELECT |
| public.v_extensions_audit | mcp_leitor | SELECT |
| public.v_extensions_audit | service_role | SELECT |
| public.v_lusha_cache_stats | ci_guards_ro | SELECT |
| public.v_lusha_cache_stats | mcp_leitor | SELECT |
| public.v_lux_enrichment_health | ci_guards_ro | SELECT |
| public.v_lux_enrichment_health | mcp_leitor | SELECT |
| public.v_sec_definer_anon_grants | ci_guards_ro | SELECT |
| public.v_sec_definer_anon_grants | mcp_leitor | SELECT |
| public.v_sec_definer_anon_grants | service_role | SELECT |
| public.vault_cookie_alert_history | authenticated | SELECT |
| public.vault_cookie_alert_history | ci_guards_ro | SELECT |
| public.vault_cookie_alert_history | mcp_leitor | SELECT |
| public.vault_cookie_alert_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.vault_cookie_snapshots | authenticated | SELECT |
| public.vault_cookie_snapshots | ci_guards_ro | SELECT |
| public.vault_cookie_snapshots | mcp_leitor | SELECT |
| public.vault_cookie_snapshots | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.warmup_profiles | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.warmup_profiles | ci_guards_ro | SELECT |
| public.warmup_profiles | mcp_leitor | SELECT |
| public.warmup_profiles | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.web_scrape_dead_letter | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_dead_letter | ci_guards_ro | SELECT |
| public.web_scrape_dead_letter | mcp_leitor | SELECT |
| public.web_scrape_dead_letter | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_queue | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_queue | ci_guards_ro | SELECT |
| public.web_scrape_queue | mcp_leitor | SELECT |
| public.web_scrape_queue | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_results | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_results | ci_guards_ro | SELECT |
| public.web_scrape_results | mcp_leitor | SELECT |
| public.web_scrape_results | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.webhook_deliveries | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webhook_deliveries | ci_guards_ro | SELECT |
| public.webhook_deliveries | mcp_leitor | SELECT |
| public.webhook_deliveries | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.webhooks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webhooks | ci_guards_ro | SELECT |
| public.webhooks | mcp_leitor | SELECT |
| public.webhooks | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.workflow_run_events | authenticated | SELECT |
| public.workflow_run_events | ci_guards_ro | SELECT |
| public.workflow_run_events | mcp_leitor | SELECT |
| public.workflow_run_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.workflow_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.workflow_runs | ci_guards_ro | SELECT |
| public.workflow_runs | mcp_leitor | SELECT |
| public.workflow_runs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.workflows | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.workflows | ci_guards_ro | SELECT |
| public.workflows | mcp_leitor | SELECT |
| public.workflows | service_role | DELETE, INSERT, SELECT, UPDATE |
| storage.bucket_lifecycle_states | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.buckets | anon | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets | authenticated | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.buckets_analytics | anon | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets_analytics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets_analytics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.buckets_vectors | anon | SELECT |
| storage.buckets_vectors | authenticated | SELECT |
| storage.buckets_vectors | service_role | SELECT |
| storage.lifecycle_abandoned_artifacts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.objects | anon | DELETE, INSERT, SELECT, UPDATE |
| storage.objects | authenticated | DELETE, INSERT, SELECT, UPDATE |
| storage.objects | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.s3_multipart_uploads | anon | SELECT |
| storage.s3_multipart_uploads | authenticated | SELECT |
| storage.s3_multipart_uploads | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.s3_multipart_uploads_parts | anon | SELECT |
| storage.s3_multipart_uploads_parts | authenticated | SELECT |
| storage.s3_multipart_uploads_parts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.vector_indexes | anon | SELECT |
| storage.vector_indexes | authenticated | SELECT |
| storage.vector_indexes | service_role | SELECT |


## Colunas (grants parciais)

| coluna | role | privilégios |
|---|---|---|
| public.email_accounts.active | authenticated | SELECT, UPDATE |
| public.email_accounts.created_at | authenticated | SELECT |
| public.email_accounts.deleted_at | authenticated | SELECT, UPDATE |
| public.email_accounts.delta_link | authenticated | SELECT |
| public.email_accounts.display_name | authenticated | SELECT, UPDATE |
| public.email_accounts.email | authenticated | SELECT |
| public.email_accounts.expires_at | authenticated | SELECT |
| public.email_accounts.history_id | authenticated | SELECT |
| public.email_accounts.id | authenticated | SELECT |
| public.email_accounts.last_error | authenticated | SELECT |
| public.email_accounts.last_polled_at | authenticated | SELECT |
| public.email_accounts.organization_id | authenticated | SELECT |
| public.email_accounts.provider | authenticated | SELECT |
| public.email_accounts.reconnect_attempts | authenticated | SELECT |
| public.email_accounts.reconnect_base_delay_seconds | authenticated | SELECT |
| public.email_accounts.reconnect_last_error | authenticated | SELECT |
| public.email_accounts.reconnect_max_attempts | authenticated | SELECT |
| public.email_accounts.reconnect_next_at | authenticated | SELECT |
| public.email_accounts.reconnect_required | authenticated | SELECT |
| public.email_accounts.scope | authenticated | SELECT |
| public.email_accounts.scope_type | authenticated | SELECT, UPDATE |
| public.email_accounts.updated_at | authenticated | SELECT |
| public.email_accounts.user_id | authenticated | SELECT, UPDATE |


## Sequences (roles da API)

| sequence | role | privilégios |
|---|---|---|
| public.arquivo_de_linhas_id_seq | authenticated | USAGE, SELECT |
| public.public_api_event_stream_seq_seq | service_role | USAGE, SELECT |


## Funcoes (EXECUTE)

| funcao | role | privilegios |
|---|---|---|
| public._dsar_pseudonymize(_tbl text, _org_id uuid, _email text, _token text, _masked_email text, _cols jsonb, _match_col text) | service_role | EXECUTE |
| public._org_credit_used(_org_id uuid, _provider text) | service_role | EXECUTE |
| public._pii_redact_jsonb(_org_id uuid, _data jsonb, _depth integer) | service_role | EXECUTE |
| public._utc_month_start() | authenticated | EXECUTE |
| public._utc_month_start() | service_role | EXECUTE |
| public.aal2_quando_mfa_obrigatorio() | authenticated | EXECUTE |
| public.aal2_quando_mfa_obrigatorio() | service_role | EXECUTE |
| public.aal2_se_administrador() | authenticated | EXECUTE |
| public.aal2_se_administrador() | service_role | EXECUTE |
| public.ab_two_proportion_test(_success_a bigint, _total_a bigint, _success_b bigint, _total_b bigint) | service_role | EXECUTE |
| public.accept_org_invite(_token text) | authenticated | EXECUTE |
| public.accept_org_invite(_token text) | service_role | EXECUTE |
| public.admin_apagar_novidade(p_id uuid) | authenticated | EXECUTE |
| public.admin_apagar_novidade(p_id uuid) | service_role | EXECUTE |
| public.admin_conceder_papel_global(p_user_id uuid, p_role app_role) | authenticated | EXECUTE |
| public.admin_conceder_papel_global(p_user_id uuid, p_role app_role) | service_role | EXECUTE |
| public.admin_listar_papeis_globais() | authenticated | EXECUTE |
| public.admin_listar_papeis_globais() | service_role | EXECUTE |
| public.admin_mfa_policy() | authenticated | EXECUTE |
| public.admin_mfa_policy() | service_role | EXECUTE |
| public.admin_revogar_papel_global(p_user_id uuid, p_role app_role) | authenticated | EXECUTE |
| public.admin_revogar_papel_global(p_user_id uuid, p_role app_role) | service_role | EXECUTE |
| public.admin_salvar_novidade(p_slug text, p_title text, p_body text, p_category text, p_version text, p_published_at timestamp with time zone) | authenticated | EXECUTE |
| public.admin_salvar_novidade(p_slug text, p_title text, p_body text, p_category text, p_version text, p_published_at timestamp with time zone) | service_role | EXECUTE |
| public.advance_recipient_step(_recipient_id uuid, _next_step integer, _next_action_at timestamp with time zone, _completed boolean, _error text) | service_role | EXECUTE |
| public.anexar_auditoria(p_tabela text) | service_role | EXECUTE |
| public.api_latency_percentiles(_path text, _hours integer) | service_role | EXECUTE |
| public.api_latency_stats(_hours integer, _limit integer, _incluir_internos boolean) | authenticated | EXECUTE |
| public.api_latency_stats(_hours integer, _limit integer, _incluir_internos boolean) | service_role | EXECUTE |
| public.api_latency_trend(_hours integer, _bucket_minutes integer, _incluir_internos boolean) | authenticated | EXECUTE |
| public.api_latency_trend(_hours integer, _bucket_minutes integer, _incluir_internos boolean) | service_role | EXECUTE |
| public.api_org_quota(_org_id uuid) | service_role | EXECUTE |
| public.apollo_cache_get(p_key text) | service_role | EXECUTE |
| public.apollo_cache_put(p_key text, p_domain text, p_status text, p_payload jsonb, p_contact_count integer, p_ttl_seconds integer) | service_role | EXECUTE |
| public.apollo_rate_consume() | service_role | EXECUTE |
| public.apollo_rate_disable(p_seconds integer, p_reason text) | service_role | EXECUTE |
| public.apply_retry_advisory(_advisory_id uuid) | authenticated | EXECUTE |
| public.apply_retry_advisory(_advisory_id uuid) | service_role | EXECUTE |
| public.apply_sla_recommendation(p_queue_kind text, p_hours integer) | authenticated | EXECUTE |
| public.apply_sla_recommendation(p_queue_kind text, p_hours integer) | service_role | EXECUTE |
| public.archive_cron_http_results() | service_role | EXECUTE |
| public.arquivar_linhas_apagadas() | service_role | EXECUTE |
| public.assert_service_or_admin() | service_role | EXECUTE |
| public.assert_service_or_platform_admin() | service_role | EXECUTE |
| public.atualiza_taxa_da_sessao_do_contato() | service_role | EXECUTE |
| public.atualiza_taxa_da_sessao_lusha() | service_role | EXECUTE |
| public.audit_log_facets(_org_id uuid) | authenticated | EXECUTE |
| public.audit_log_facets(_org_id uuid) | service_role | EXECUTE |
| public.audit_logs_append_only() | service_role | EXECUTE |
| public.audit_stream_commit(_stream_id uuid, _status text, _row_count integer, _http_status integer, _error text, _duration_ms integer, _window_from timestamp with time zone, _window_to timestamp with time zone, _last_created_at timestamp with time zone, _last_id uuid) | service_role | EXECUTE |
| public.audit_stream_delete(_stream_id uuid) | authenticated | EXECUTE |
| public.audit_stream_delete(_stream_id uuid) | service_role | EXECUTE |
| public.audit_stream_fetch(_stream_id uuid, _limit integer) | service_role | EXECUTE |
| public.audit_stream_is_service() | service_role | EXECUTE |
| public.audit_stream_passphrase() | service_role | EXECUTE |
| public.audit_stream_save(_stream_id uuid, _name text, _endpoint_url text, _format text, _auth_header_name text, _auth_value text, _filters_actions text[], _filters_tables text[]) | authenticated | EXECUTE |
| public.audit_stream_save(_stream_id uuid, _name text, _endpoint_url text, _format text, _auth_header_name text, _auth_value text, _filters_actions text[], _filters_tables text[]) | service_role | EXECUTE |
| public.audit_stream_secret(_stream_id uuid) | service_role | EXECUTE |
| public.audit_stream_set_active(_stream_id uuid, _active boolean) | service_role | EXECUTE |
| public.auditar_contato_lusha() | service_role | EXECUTE |
| public.authenticate_api_key(_key_hash text, _limit integer) | service_role | EXECUTE |
| public.auto_tune_queue_slas(p_hours integer, p_min_drift_pct numeric) | service_role | EXECUTE |
| public.calcular_ciclo_de_vida_empresa(p_company_id uuid) | service_role | EXECUTE |
| public.calcular_taxa_enriquecimento(p_sessao uuid) | service_role | EXECUTE |
| public.campaign_ab_stats(_campaign_id uuid) | authenticated | EXECUTE |
| public.campaign_ab_stats(_campaign_id uuid) | service_role | EXECUTE |
| public.campaign_step_stats(_campaign_id uuid) | authenticated | EXECUTE |
| public.campaign_step_stats(_campaign_id uuid) | service_role | EXECUTE |
| public.campaigns_status_transicao_valida() | service_role | EXECUTE |
| public.can_access(_org_id uuid, _user_id uuid, _resource text, _action text) | service_role | EXECUTE |
| public.cancel_account_deletion() | authenticated | EXECUTE |
| public.cancel_account_deletion() | service_role | EXECUTE |
| public.capture_api_latency_snapshots(_hours integer) | service_role | EXECUTE |
| public.capture_circuit_breaker_snapshots() | service_role | EXECUTE |
| public.capture_db_health_snapshot() | service_role | EXECUTE |
| public.capture_dlq_health_snapshots() | service_role | EXECUTE |
| public.capture_instagram_dlq_health_snapshots() | service_role | EXECUTE |
| public.capture_sla_snapshot(p_hours integer) | service_role | EXECUTE |
| public.capture_web_dlq_health_snapshots() | service_role | EXECUTE |
| public.chamada_de_servico() | service_role | EXECUTE |
| public.check_api_key_rate_limit(_api_key_id uuid, _limit integer) | service_role | EXECUTE |
| public.check_auth_rate_limit(p_identifier text, p_max_attempts integer, p_window_minutes integer) | service_role | EXECUTE |
| public.check_auth_rate_limit_distinct_ips(p_identifier text, p_caller_ip text, p_max_identifiers integer) | service_role | EXECUTE |
| public.check_oracle_rate_limit(_organization_id uuid, _action text, _limit integer) | service_role | EXECUTE |
| public.check_org_credit_budget(_org_id uuid, _provider text, _units integer) | service_role | EXECUTE |
| public.check_org_function_rate_limit(_function_name text, _scope_kind text, _scope_id uuid, _limit integer) | service_role | EXECUTE |
| public.circuit_breaker_settings_touch() | authenticated | EXECUTE |
| public.circuit_breaker_settings_touch() | service_role | EXECUTE |
| public.claim_instagram_job(p_worker_id text, p_batch_size integer) | service_role | EXECUTE |
| public.claim_instagram_tasks(_organization_id uuid, _limit integer, _worker text) | service_role | EXECUTE |
| public.claim_paused_workflow_run(_worker_id text) | service_role | EXECUTE |
| public.claim_scrape_tasks(_limit integer, _worker text) | service_role | EXECUTE |
| public.claim_web_scrape_tasks(_limit integer, _worker text) | service_role | EXECUTE |
| public.claim_workflow_run(_worker_id text, _lease_seconds integer, _workflow_id uuid, _run_id uuid) | service_role | EXECUTE |
| public.cleanup_old_idempotency_keys() | authenticated | EXECUTE |
| public.cleanup_old_idempotency_keys() | service_role | EXECUTE |
| public.cnpj_claim_enrich_jobs(_limit integer) | service_role | EXECUTE |
| public.cnpj_reserve_rate_slot(_source text, _limit_per_minute integer) | service_role | EXECUTE |
| public.company_analytics_summary(_org_id uuid) | authenticated | EXECUTE |
| public.company_analytics_summary(_org_id uuid) | service_role | EXECUTE |
| public.company_facet_counts(p_org_id uuid) | authenticated | EXECUTE |
| public.company_facet_counts(p_org_id uuid) | service_role | EXECUTE |
| public.company_growth_trend(_org_id uuid, _months integer) | authenticated | EXECUTE |
| public.company_growth_trend(_org_id uuid, _months integer) | service_role | EXECUTE |
| public.company_ipc_distribution(_org_id uuid) | authenticated | EXECUTE |
| public.company_ipc_distribution(_org_id uuid) | service_role | EXECUTE |
| public.company_sector_distribution(_org_id uuid, _limit integer) | authenticated | EXECUTE |
| public.company_sector_distribution(_org_id uuid, _limit integer) | service_role | EXECUTE |
| public.company_source_distribution(_org_id uuid, _limit integer) | authenticated | EXECUTE |
| public.company_source_distribution(_org_id uuid, _limit integer) | service_role | EXECUTE |
| public.complete_scrape_task(_id uuid) | service_role | EXECUTE |
| public.complete_web_scrape_task(_id uuid, _result_id uuid) | service_role | EXECUTE |
| public.complete_workflow_step(_run_id uuid, _worker_id text, _step_name text, _payload jsonb) | service_role | EXECUTE |
| public.compute_deal_prediction(_deal_id uuid) | service_role | EXECUTE |
| public.compute_lead_score(_stakeholder_id uuid) | service_role | EXECUTE |
| public.compute_sla_backoff(p_sla_seconds integer, p_attempt integer) | authenticated | EXECUTE |
| public.compute_sla_backoff(p_sla_seconds integer, p_attempt integer) | service_role | EXECUTE |
| public.conciliar_tentativas_login() | service_role | EXECUTE |
| public.consentimento_permite(_org uuid, _email text, _finalidade text) | authenticated | EXECUTE |
| public.consentimento_permite(_org uuid, _email text, _finalidade text) | service_role | EXECUTE |
| public.consume_warmup_slot(_campaign_id uuid, _count integer) | service_role | EXECUTE |
| public.contar_registros_do_membro(p_org uuid, p_de uuid) | authenticated | EXECUTE |
| public.contar_registros_do_membro(p_org uuid, p_de uuid) | service_role | EXECUTE |
| public.count_audit_logs(_org_id uuid, _from timestamp with time zone, _to timestamp with time zone, _action text, _table_name text, _actor_id uuid) | authenticated | EXECUTE |
| public.count_audit_logs(_org_id uuid, _from timestamp with time zone, _to timestamp with time zone, _action text, _table_name text, _actor_id uuid) | service_role | EXECUTE |
| public.count_recent_org_violations(_window_minutes integer) | service_role | EXECUTE |
| public.create_default_deal_stages(_user_id uuid) | authenticated | EXECUTE |
| public.create_default_deal_stages(_user_id uuid) | service_role | EXECUTE |
| public.create_dsar_request(_org_id uuid, _request_type text, _subject_email text, _subject_name text, _subject_user_id uuid, _legal_basis text, _notes text, _subject_handles text[], _subject_urls text[]) | authenticated | EXECUTE |
| public.create_dsar_request(_org_id uuid, _request_type text, _subject_email text, _subject_name text, _subject_user_id uuid, _legal_basis text, _notes text, _subject_handles text[], _subject_urls text[]) | service_role | EXECUTE |
| public.cron_http_resumo(p_horas integer) | authenticated | EXECUTE |
| public.cron_http_resumo(p_horas integer) | service_role | EXECUTE |
| public.current_request_ip() | authenticated | EXECUTE |
| public.current_request_ip() | service_role | EXECUTE |
| public.dashboard_sparklines(p_org_id uuid, p_dias integer) | authenticated | EXECUTE |
| public.dashboard_sparklines(p_org_id uuid, p_dias integer) | service_role | EXECUTE |
| public.deal_visivel(_company_id uuid, _owner_id uuid, _org_id uuid) | authenticated | EXECUTE |
| public.deal_visivel(_company_id uuid, _owner_id uuid, _org_id uuid) | service_role | EXECUTE |
| public.decide_ab_winner(_campaign_id uuid) | service_role | EXECUTE |
| public.default_org_for_current_user() | authenticated | EXECUTE |
| public.default_org_for_current_user() | service_role | EXECUTE |
| public.default_role_permissions() | authenticated | EXECUTE |
| public.default_role_permissions() | service_role | EXECUTE |
| public.default_sla_seconds(_queue_kind text) | authenticated | EXECUTE |
| public.default_sla_seconds(_queue_kind text) | service_role | EXECUTE |
| public.defer_scrape_task(_id uuid, _delay_secs integer, _reason text) | service_role | EXECUTE |
| public.defer_web_scrape_task(_id uuid, _delay_secs integer, _reason text) | service_role | EXECUTE |
| public.dismiss_next_best_action(_id uuid) | authenticated | EXECUTE |
| public.dismiss_next_best_action(_id uuid) | service_role | EXECUTE |
| public.dismiss_retry_advisory(_advisory_id uuid) | authenticated | EXECUTE |
| public.dismiss_retry_advisory(_advisory_id uuid) | service_role | EXECUTE |
| public.dlq_health_metrics() | authenticated | EXECUTE |
| public.dlq_health_metrics() | service_role | EXECUTE |
| public.dlq_health_trend(_hours integer) | authenticated | EXECUTE |
| public.dlq_health_trend(_hours integer) | service_role | EXECUTE |
| public.dlq_purge_stale_network_errors(_days integer) | service_role | EXECUTE |
| public.dlq_top_reasons(_limit integer) | service_role | EXECUTE |
| public.dsar_sla_alerts(_org_id uuid, _within_days integer) | authenticated | EXECUTE |
| public.dsar_sla_alerts(_org_id uuid, _within_days integer) | service_role | EXECUTE |
| public.dsar_token(_value text) | authenticated | EXECUTE |
| public.dsar_token(_value text) | service_role | EXECUTE |
| public.duplicate_email_template(_template_id uuid, _name text) | authenticated | EXECUTE |
| public.duplicate_email_template(_template_id uuid, _name text) | service_role | EXECUTE |
| public.enfileirar_evento_execucao(_organization_id uuid, _event text, _payload jsonb) | service_role | EXECUTE |
| public.enforce_incident_public_admin() | service_role | EXECUTE |
| public.enforce_soft_delete_admin_only() | service_role | EXECUTE |
| public.enqueue_scrape_task(_scrape_job_id uuid, _source text, _payload jsonb, _max_attempts integer, _priority integer) | service_role | EXECUTE |
| public.enqueue_webhook_event() | service_role | EXECUTE |
| public.enrichment_cost_summary(_days integer) | authenticated | EXECUTE |
| public.enrichment_cost_summary(_days integer) | service_role | EXECUTE |
| public.enrichment_funnel_counts() | authenticated | EXECUTE |
| public.enrichment_funnel_counts() | service_role | EXECUTE |
| public.erase_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid, _reason text, _subject_handles text[], _subject_urls text[]) | service_role | EXECUTE |
| public.evaluate_api_latency_alerts(_p95_critical_ms integer, _consecutive integer, _cooldown_hours integer) | service_role | EXECUTE |
| public.evaluate_circuit_breaker_alerts() | service_role | EXECUTE |
| public.evaluate_dlq_alerts(_pending_critical integer, _consecutive integer, _cooldown_hours integer) | service_role | EXECUTE |
| public.evaluate_org_violation_alerts() | service_role | EXECUTE |
| public.evaluate_partition_policies() | authenticated | EXECUTE |
| public.evaluate_partition_policies() | service_role | EXECUTE |
| public.evaluate_vault_cookie_alerts() | service_role | EXECUTE |
| public.excluir_workspace(p_org uuid, p_confirmacao text) | authenticated | EXECUTE |
| public.excluir_workspace(p_org uuid, p_confirmacao text) | service_role | EXECUTE |
| public.exige_empresa() | service_role | EXECUTE |
| public.exigir_aal2_admin() | service_role | EXECUTE |
| public.export_audit_logs(_org_id uuid, _from timestamp with time zone, _to timestamp with time zone, _action text, _table_name text, _actor_id uuid, _after_created_at timestamp with time zone, _after_id uuid, _limit integer) | authenticated | EXECUTE |
| public.export_audit_logs(_org_id uuid, _from timestamp with time zone, _to timestamp with time zone, _action text, _table_name text, _actor_id uuid, _after_created_at timestamp with time zone, _after_id uuid, _limit integer) | service_role | EXECUTE |
| public.export_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid, _subject_handles text[], _subject_urls text[]) | authenticated | EXECUTE |
| public.export_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid, _subject_handles text[], _subject_urls text[]) | service_role | EXECUTE |
| public.exposicao_de_visitante() | authenticated | EXECUTE |
| public.exposicao_de_visitante() | service_role | EXECUTE |
| public.fail_scrape_task(_id uuid, _error text, _transient boolean) | service_role | EXECUTE |
| public.fail_web_scrape_task(_id uuid, _error text, _transient boolean, _failure_reason text) | service_role | EXECUTE |
| public.fail_workflow_step(_run_id uuid, _worker_id text, _step_name text, _error text, _retry boolean) | service_role | EXECUTE |
| public.finish_workflow_run(_run_id uuid, _worker_id text) | service_role | EXECUTE |
| public.fn_lusha_contact_cache_lookup(p_linkedin_url text, p_organization_id uuid) | authenticated | EXECUTE |
| public.fn_lusha_contact_cache_lookup(p_linkedin_url text, p_organization_id uuid) | service_role | EXECUTE |
| public.fn_lusha_contact_mark_cache_hit(p_id uuid) | service_role | EXECUTE |
| public.fn_lux_cache_gate(p_linkedin_url text, p_organization_id uuid) | authenticated | EXECUTE |
| public.fn_lux_cache_gate(p_linkedin_url text, p_organization_id uuid) | service_role | EXECUTE |
| public.fn_lux_cache_stats(p_organization_id uuid) | service_role | EXECUTE |
| public.fn_lux_enrichment_gate(p_linkedin_url text, p_organization_id uuid) | service_role | EXECUTE |
| public.fn_lux_save_enriched_contact(p_organization_id uuid, p_user_id uuid, p_linkedin_url text, p_lusha_company_name text, p_full_name text, p_enrichment_status text, p_raw_payload jsonb, p_has_email boolean, p_has_phone boolean, p_dedup_hash text, p_session_id text) | service_role | EXECUTE |
| public.fn_mark_contact_rechecked(p_id uuid, p_enrichment_status text) | authenticated | EXECUTE |
| public.fn_mark_contact_rechecked(p_id uuid, p_enrichment_status text) | service_role | EXECUTE |
| public.fn_web_scrape_regression_check(_threshold numeric) | service_role | EXECUTE |
| public.fulfill_dsar_request(_org_id uuid, _request_id uuid, _notes text) | authenticated | EXECUTE |
| public.fulfill_dsar_request(_org_id uuid, _request_id uuid, _notes text) | service_role | EXECUTE |
| public.garante_org_existente_no_log() | service_role | EXECUTE |
| public.generate_scim_token(p_org_id uuid) | authenticated | EXECUTE |
| public.generate_scim_token(p_org_id uuid) | service_role | EXECUTE |
| public.get_dashboard_stats(p_org_id uuid) | authenticated | EXECUTE |
| public.get_dashboard_stats(p_org_id uuid) | service_role | EXECUTE |
| public.get_hubspot_api_key(p_org_id uuid) | service_role | EXECUTE |
| public.get_my_ip_access() | service_role | EXECUTE |
| public.get_my_ip_status() | authenticated | EXECUTE |
| public.get_my_ip_status() | service_role | EXECUTE |
| public.get_public_status() | anon | EXECUTE |
| public.get_public_status() | authenticated | EXECUTE |
| public.get_public_status() | service_role | EXECUTE |
| public.get_public_uptime(_days integer) | anon | EXECUTE |
| public.get_public_uptime(_days integer) | authenticated | EXECUTE |
| public.get_public_uptime(_days integer) | service_role | EXECUTE |
| public.get_sector_summary(p_org_id uuid) | service_role | EXECUTE |
| public.get_survey_by_token(_token text) | anon | EXECUTE |
| public.get_survey_by_token(_token text) | authenticated | EXECUTE |
| public.get_survey_by_token(_token text) | service_role | EXECUTE |
| public.get_warmup_slot(_org_id uuid, _campaign_id uuid) | service_role | EXECUTE |
| public.guard_api_key_interna() | service_role | EXECUTE |
| public.guard_dono_da_organizacao() | service_role | EXECUTE |
| public.guard_soft_delete_apenas_admin() | service_role | EXECUTE |
| public.handle_new_organization() | authenticated | EXECUTE |
| public.handle_new_organization() | service_role | EXECUTE |
| public.handle_new_user() | authenticated | EXECUTE |
| public.handle_new_user() | service_role | EXECUTE |
| public.handle_updated_at() | authenticated | EXECUTE |
| public.handle_updated_at() | service_role | EXECUTE |
| public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role) | authenticated | EXECUTE |
| public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role) | service_role | EXECUTE |
| public.has_permission(_org_id uuid, _user_id uuid, _resource text, _action text) | authenticated | EXECUTE |
| public.has_permission(_org_id uuid, _user_id uuid, _resource text, _action text) | service_role | EXECUTE |
| public.has_role(_user_id uuid, _role app_role) | authenticated | EXECUTE |
| public.has_role(_user_id uuid, _role app_role) | service_role | EXECUTE |
| public.heartbeat_workflow_run(_run_id uuid, _worker_id text, _lease_seconds integer) | service_role | EXECUTE |
| public.herda_soft_delete_da_empresa() | service_role | EXECUTE |
| public.increment_version() | authenticated | EXECUTE |
| public.increment_version() | service_role | EXECUTE |
| public.indicadores_360_lux(p_chave text) | anon | EXECUTE |
| public.indicadores_360_lux(p_chave text) | authenticated | EXECUTE |
| public.indicadores_360_lux(p_chave text) | service_role | EXECUTE |
| public.ip_blocked_org(_user_id uuid) | service_role | EXECUTE |
| public.ip_in_cidr(_ip text, _cidr text) | authenticated | EXECUTE |
| public.ip_in_cidr(_ip text, _cidr text) | service_role | EXECUTE |
| public.ipc_config_unico_ativo() | service_role | EXECUTE |
| public.ipc_qualified_threshold() | authenticated | EXECUTE |
| public.ipc_qualified_threshold() | service_role | EXECUTE |
| public.is_ip_allowed(_org_id uuid, _ip text) | service_role | EXECUTE |
| public.is_org_member(_org_id uuid, _user_id uuid) | authenticated | EXECUTE |
| public.is_org_member(_org_id uuid, _user_id uuid) | service_role | EXECUTE |
| public.is_places_api_new_enabled() | service_role | EXECUTE |
| public.is_service_role() | service_role | EXECUTE |
| public.lead_score_amostra(_org_id uuid) | service_role | EXECUTE |
| public.lead_score_bruto(_org_id uuid, _pesos jsonb) | service_role | EXECUTE |
| public.lead_score_bruto_stakeholder(_stakeholder_id uuid, _pesos jsonb) | service_role | EXECUTE |
| public.lead_score_com_modelo(_stakeholder_id uuid) | service_role | EXECUTE |
| public.lead_score_features(_stakeholder_id uuid) | service_role | EXECUTE |
| public.lead_score_modelo_ativo(_org_id uuid) | authenticated | EXECUTE |
| public.lead_score_modelo_ativo(_org_id uuid) | service_role | EXECUTE |
| public.limpar_restos_de_empresa_apagada(_confirmar boolean) | authenticated | EXECUTE |
| public.limpar_restos_de_empresa_apagada(_confirmar boolean) | service_role | EXECUTE |
| public.list_dsar_requests(_org_id uuid) | authenticated | EXECUTE |
| public.list_dsar_requests(_org_id uuid) | service_role | EXECUTE |
| public.list_my_sessions() | authenticated | EXECUTE |
| public.list_my_sessions() | service_role | EXECUTE |
| public.list_next_best_actions(_org_id uuid, _limit integer, _include_dismissed boolean) | authenticated | EXECUTE |
| public.list_next_best_actions(_org_id uuid, _limit integer, _include_dismissed boolean) | service_role | EXECUTE |
| public.list_pii_rules(_org_id uuid) | authenticated | EXECUTE |
| public.list_pii_rules(_org_id uuid) | service_role | EXECUTE |
| public.lixeira_excluir_definitivo(_org_id uuid, _tabela text, _id uuid) | authenticated | EXECUTE |
| public.lixeira_excluir_definitivo(_org_id uuid, _tabela text, _id uuid) | service_role | EXECUTE |
| public.lixeira_exige_admin(_org_id uuid, _tabela text) | service_role | EXECUTE |
| public.lixeira_listar(_org_id uuid, _tabela text, _coluna_rotulo text, _limite integer) | authenticated | EXECUTE |
| public.lixeira_listar(_org_id uuid, _tabela text, _coluna_rotulo text, _limite integer) | service_role | EXECUTE |
| public.lixeira_restaurar(_org_id uuid, _tabela text, _id uuid) | authenticated | EXECUTE |
| public.lixeira_restaurar(_org_id uuid, _tabela text, _id uuid) | service_role | EXECUTE |
| public.lixeira_tabela_permitida(_tabela text) | service_role | EXECUTE |
| public.log_audit_event() | authenticated | EXECUTE |
| public.log_audit_event() | service_role | EXECUTE |
| public.log_audit_event_safe() | service_role | EXECUTE |
| public.log_automation_event(_organization_id uuid, _phase text, _status text, _level text, _message text, _failure_reason text, _error_detail text, _source text, _workflow_id uuid, _run_id uuid, _scrape_job_id uuid, _queue_task_id uuid, _step_name text, _step_index integer, _http_status integer, _transient boolean, _duration_ms integer, _attempt integer, _max_attempts integer, _correlation_id uuid, _worker_id text, _metadata jsonb) | service_role | EXECUTE |
| public.log_deal_stage_change() | authenticated | EXECUTE |
| public.log_deal_stage_change() | service_role | EXECUTE |
| public.log_queue_sla_change() | authenticated | EXECUTE |
| public.log_queue_sla_change() | service_role | EXECUTE |
| public.lux_preenche_organizacao_da_linha_pai() | service_role | EXECUTE |
| public.marcar_log_de_chave_interna() | service_role | EXECUTE |
| public.mark_email_template_used(_template_id uuid) | authenticated | EXECUTE |
| public.mark_email_template_used(_template_id uuid) | service_role | EXECUTE |
| public.mascarar_contato_lusha(_valor text) | service_role | EXECUTE |
| public.message_channel_passphrase() | service_role | EXECUTE |
| public.message_channel_save(_channel_id uuid, _channel text, _name text, _account_ref text, _from_number text, _secret text) | authenticated | EXECUTE |
| public.message_channel_save(_channel_id uuid, _channel text, _name text, _account_ref text, _from_number text, _secret text) | service_role | EXECUTE |
| public.message_channel_secret(_channel_id uuid) | authenticated | EXECUTE |
| public.message_channel_secret(_channel_id uuid) | service_role | EXECUTE |
| public.minha_quota_api() | authenticated | EXECUTE |
| public.minha_quota_api() | service_role | EXECUTE |
| public.my_account_deletion_request() | authenticated | EXECUTE |
| public.my_account_deletion_request() | service_role | EXECUTE |
| public.my_deletion_dsar_status() | authenticated | EXECUTE |
| public.my_deletion_dsar_status() | service_role | EXECUTE |
| public.nba_recommend(_days_since integer, _win_prob integer, _has_email boolean, _has_phone boolean, _has_linkedin boolean) | authenticated | EXECUTE |
| public.nba_recommend(_days_since integer, _win_prob integer, _has_email boolean, _has_phone boolean, _has_linkedin boolean) | service_role | EXECUTE |
| public.normal_two_sided_p(_z double precision) | service_role | EXECUTE |
| public.normaliza_email_do_convite() | service_role | EXECUTE |
| public.normalize_suppression_email() | authenticated | EXECUTE |
| public.normalize_suppression_email() | service_role | EXECUTE |
| public.notificar_tarefas_vencidas() | service_role | EXECUTE |
| public.notify_on_enrichment() | authenticated | EXECUTE |
| public.notify_on_enrichment() | service_role | EXECUTE |
| public.notify_on_workflow_complete() | authenticated | EXECUTE |
| public.notify_on_workflow_complete() | service_role | EXECUTE |
| public.org_cnpj_auto_enrich(p_org_id uuid) | authenticated | EXECUTE |
| public.org_cnpj_auto_enrich(p_org_id uuid) | service_role | EXECUTE |
| public.org_credit_budget_status(_org_id uuid, _provider text) | authenticated | EXECUTE |
| public.org_credit_budget_status(_org_id uuid, _provider text) | service_role | EXECUTE |
| public.org_member_last_ips(_org_id uuid) | authenticated | EXECUTE |
| public.org_member_last_ips(_org_id uuid) | service_role | EXECUTE |
| public.org_mfa_policy(p_org_id uuid) | authenticated | EXECUTE |
| public.org_mfa_policy(p_org_id uuid) | service_role | EXECUTE |
| public.organizacao_para_aviso(_user_id uuid) | service_role | EXECUTE |
| public.pg_catalog_rls_tables() | authenticated | EXECUTE |
| public.pg_catalog_rls_tables() | service_role | EXECUTE |
| public.pg_columns_for_insert(_table_name text) | authenticated | EXECUTE |
| public.pg_columns_for_insert(_table_name text) | service_role | EXECUTE |
| public.pg_net_health(_window_hours integer) | service_role | EXECUTE |
| public.pg_net_watchdog_should_notify(_admin_id uuid, _cooldown_minutes integer) | service_role | EXECUTE |
| public.pg_net_watchdog_try_lock() | service_role | EXECUTE |
| public.pii_active_rules(_org_id uuid) | service_role | EXECUTE |
| public.pii_apply_category(_value text, _category text, _action text) | authenticated | EXECUTE |
| public.pii_apply_category(_value text, _category text, _action text) | service_role | EXECUTE |
| public.pii_hash(_value text) | authenticated | EXECUTE |
| public.pii_hash(_value text) | service_role | EXECUTE |
| public.pii_redact_jsonb(_org_id uuid, _data jsonb) | service_role | EXECUTE |
| public.pii_redact_text(_org_id uuid, _value text) | authenticated | EXECUTE |
| public.pii_redact_text(_org_id uuid, _value text) | service_role | EXECUTE |
| public.pii_regex(_category text) | authenticated | EXECUTE |
| public.pii_regex(_category text) | service_role | EXECUTE |
| public.pii_scan(_org_id uuid) | authenticated | EXECUTE |
| public.pii_scan(_org_id uuid) | service_role | EXECUTE |
| public.pode_ver_registro(_visibility text, _owner_id uuid, _org_id uuid) | authenticated | EXECUTE |
| public.pode_ver_registro(_visibility text, _owner_id uuid, _org_id uuid) | service_role | EXECUTE |
| public.prevent_user_id_change() | authenticated | EXECUTE |
| public.prevent_user_id_change() | service_role | EXECUTE |
| public.prevent_workflow_run_events_update() | service_role | EXECUTE |
| public.process_due_account_deletions(_limit integer) | service_role | EXECUTE |
| public.propaga_soft_delete_stakeholders() | service_role | EXECUTE |
| public.prune_api_latency_snapshots() | service_role | EXECUTE |
| public.prune_api_request_logs(retention_days integer) | service_role | EXECUTE |
| public.prune_audit_logs(retention_days integer) | service_role | EXECUTE |
| public.prune_auth_rate_limits() | service_role | EXECUTE |
| public.prune_automation_execution_logs(retention_days integer) | service_role | EXECUTE |
| public.prune_campaign_events(retention_days integer) | service_role | EXECUTE |
| public.prune_circuit_breaker_snapshots(_retention_days integer) | service_role | EXECUTE |
| public.prune_client_error_reports(p_dias integer) | service_role | EXECUTE |
| public.prune_cron_job_run_details(_retention_days integer, _batch integer) | service_role | EXECUTE |
| public.prune_db_health_snapshots(_retention_days integer) | service_role | EXECUTE |
| public.prune_dlq_health_snapshots() | service_role | EXECUTE |
| public.prune_email_sync_log(retention_days integer) | service_role | EXECUTE |
| public.prune_health_checks(retention_days integer) | service_role | EXECUTE |
| public.prune_pg_net_health_snapshots(retention_days integer) | service_role | EXECUTE |
| public.prune_qa_reaper_runs(_retention_days integer) | service_role | EXECUTE |
| public.prune_rate_limit_windows(retention_days integer) | service_role | EXECUTE |
| public.prune_scheduled_report_runs(_retention_days integer) | service_role | EXECUTE |
| public.public_api_event_stream_espelhar() | service_role | EXECUTE |
| public.public_api_evento_assinatura(_key_hash text, _url text, _table_name text, _action text) | service_role | EXECUTE |
| public.public_api_evento_desassinatura(_key_hash text, _id text) | service_role | EXECUTE |
| public.public_api_evento_disparar_teste(_key_hash text) | service_role | EXECUTE |
| public.public_api_eventos_zapier(_key_hash text, _limit integer, _after text, _table_name text, _action text) | service_role | EXECUTE |
| public.public_api_events(_key_hash text, _limit integer, _after uuid, _table_name text, _action text) | service_role | EXECUTE |
| public.public_api_list(_key_hash text, _table_name text, _limit integer, _offset integer, _name text, _sector text) | service_role | EXECUTE |
| public.public_api_me(_key_hash text) | service_role | EXECUTE |
| public.public_api_url_publica(_url text) | service_role | EXECUTE |
| public.purge_dead_letter(_replayed_retention_days integer, _stale_retention_days integer) | authenticated | EXECUTE |
| public.purge_dead_letter(_replayed_retention_days integer, _stale_retention_days integer) | service_role | EXECUTE |
| public.purge_soft_deleted() | service_role | EXECUTE |
| public.quer_notificacao(_user_id uuid, _type text) | service_role | EXECUTE |
| public.read_audit_logs_safe(_org_id uuid, _limit integer, _offset integer, _action text, _tables text[], _from timestamp with time zone, _to timestamp with time zone) | authenticated | EXECUTE |
| public.read_audit_logs_safe(_org_id uuid, _limit integer, _offset integer, _action text, _tables text[], _from timestamp with time zone, _to timestamp with time zone) | service_role | EXECUTE |
| public.read_client_error_summary(_org_id uuid, _horas integer, _limite integer) | authenticated | EXECUTE |
| public.read_client_error_summary(_org_id uuid, _horas integer, _limite integer) | service_role | EXECUTE |
| public.read_login_attempts(_org_id uuid, _horas integer, _resultado text, _limite integer, _deslocamento integer) | authenticated | EXECUTE |
| public.read_login_attempts(_org_id uuid, _horas integer, _resultado text, _limite integer, _deslocamento integer) | service_role | EXECUTE |
| public.reap_stuck_campaign_messages(p_stale_after_seconds integer) | service_role | EXECUTE |
| public.reap_stuck_queue_tasks(p_stale_after_seconds integer) | service_role | EXECUTE |
| public.reatribuir_registros(p_org uuid, p_de uuid, p_para uuid) | authenticated | EXECUTE |
| public.reatribuir_registros(p_org uuid, p_de uuid, p_para uuid) | service_role | EXECUTE |
| public.recalcular_ciclo_de_vida_empresa(p_company_id uuid) | service_role | EXECUTE |
| public.recalcular_ciclo_de_vida_todas(p_org_id uuid) | service_role | EXECUTE |
| public.recontar_reunioes_campanha(p_org_id uuid) | service_role | EXECUTE |
| public.record_campaign_event(_recipient_id uuid, _event_type text, _url text, _ip text, _ua text) | service_role | EXECUTE |
| public.record_campaign_reply(_provider text, _provider_message_id text, _thread_id text, _in_reply_to text, _from_email text, _from_name text, _subject text, _snippet text, _body text, _received_at timestamp with time zone, _email_account_id uuid) | service_role | EXECUTE |
| public.record_org_violation(_expected_org uuid, _payload jsonb) | authenticated | EXECUTE |
| public.record_org_violation(_expected_org uuid, _payload jsonb) | service_role | EXECUTE |
| public.record_places_api_call(_organization_id uuid, _tier text, _calls integer) | service_role | EXECUTE |
| public.record_vault_cookie_snapshots(_payload jsonb) | service_role | EXECUTE |
| public.reenfileirar_enriquecimento(p_dias integer, p_limite integer) | service_role | EXECUTE |
| public.refresh_deal_prediction(_deal_id uuid) | service_role | EXECUTE |
| public.refresh_lead_score(_stakeholder_id uuid) | service_role | EXECUTE |
| public.refresh_next_best_actions(_org_id uuid) | authenticated | EXECUTE |
| public.refresh_next_best_actions(_org_id uuid) | service_role | EXECUTE |
| public.refresh_org_scores(_org_id uuid) | authenticated | EXECUTE |
| public.refresh_org_scores(_org_id uuid) | service_role | EXECUTE |
| public.registrar_exportacao(_org_id uuid, _tela text, _linhas integer) | authenticated | EXECUTE |
| public.registrar_exportacao(_org_id uuid, _tela text, _linhas integer) | service_role | EXECUTE |
| public.registrar_reuniao_campanha(p_company_id uuid, p_deal_id uuid) | service_role | EXECUTE |
| public.registrar_tentativa_login(p_email text, p_ip text, p_user_agent text, p_bloqueada boolean, p_bloqueio_por_ip boolean) | service_role | EXECUTE |
| public.replay_dead_letter(_dlq_id uuid) | authenticated | EXECUTE |
| public.replay_dead_letter(_dlq_id uuid) | service_role | EXECUTE |
| public.replay_dead_letter_batch(_organization_id uuid, _limit integer) | authenticated | EXECUTE |
| public.replay_dead_letter_batch(_organization_id uuid, _limit integer) | service_role | EXECUTE |
| public.replay_instagram_dead_letter_batch(p_organization_id uuid, p_dlq_ids uuid[], p_limit integer, p_actor uuid, p_reason text) | service_role | EXECUTE |
| public.replay_web_dead_letter_batch(p_organization_id uuid, p_dlq_ids uuid[], p_limit integer, p_actor uuid, p_reason text) | authenticated | EXECUTE |
| public.replay_web_dead_letter_batch(p_organization_id uuid, p_dlq_ids uuid[], p_limit integer, p_actor uuid, p_reason text) | service_role | EXECUTE |
| public.request_account_deletion(_confirmation text, _reason text) | authenticated | EXECUTE |
| public.request_account_deletion(_confirmation text, _reason text) | service_role | EXECUTE |
| public.require_lost_reason_on_loss() | service_role | EXECUTE |
| public.reset_circuit_breaker(_service_name text) | authenticated | EXECUTE |
| public.reset_circuit_breaker(_service_name text) | service_role | EXECUTE |
| public.resolve_bi_embed_token(_token_hash text) | service_role | EXECUTE |
| public.restos_de_empresa_apagada() | authenticated | EXECUTE |
| public.restos_de_empresa_apagada() | service_role | EXECUTE |
| public.revoke_my_session(_session_id uuid) | authenticated | EXECUTE |
| public.revoke_my_session(_session_id uuid) | service_role | EXECUTE |
| public.revoke_other_sessions() | authenticated | EXECUTE |
| public.revoke_other_sessions() | service_role | EXECUTE |
| public.rollback_retry_advisory(_advisory_id uuid) | authenticated | EXECUTE |
| public.rollback_retry_advisory(_advisory_id uuid) | service_role | EXECUTE |
| public.run_readonly_query(query text, max_rows integer) | mcp_leitor | EXECUTE |
| public.run_readonly_query(query text, max_rows integer) | service_role | EXECUTE |
| public.scrape_jobs_set_config_hash() | authenticated | EXECUTE |
| public.scrape_jobs_set_config_hash() | service_role | EXECUTE |
| public.seed_default_lost_reasons(_org_id uuid) | service_role | EXECUTE |
| public.seed_role_permissions() | service_role | EXECUTE |
| public.set_deal_closed_at() | service_role | EXECUTE |
| public.set_deal_closed_at_insert() | service_role | EXECUTE |
| public.set_org_cnpj_auto_enrich(p_org_id uuid, p_enabled boolean) | authenticated | EXECUTE |
| public.set_org_cnpj_auto_enrich(p_org_id uuid, p_enabled boolean) | service_role | EXECUTE |
| public.set_org_credit_budget(_org_id uuid, _monthly_credit_limit integer, _provider text) | authenticated | EXECUTE |
| public.set_org_credit_budget(_org_id uuid, _monthly_credit_limit integer, _provider text) | service_role | EXECUTE |
| public.set_org_mfa_required(p_org_id uuid, p_required boolean) | authenticated | EXECUTE |
| public.set_org_mfa_required(p_org_id uuid, p_required boolean) | service_role | EXECUTE |
| public.set_pii_rule(_org_id uuid, _category text, _action text, _enabled boolean) | authenticated | EXECUTE |
| public.set_pii_rule(_org_id uuid, _category text, _action text, _enabled boolean) | service_role | EXECUTE |
| public.set_places_api_new_flag(_enabled boolean) | authenticated | EXECUTE |
| public.set_places_api_new_flag(_enabled boolean) | service_role | EXECUTE |
| public.set_require_admin_mfa_flag(_enabled boolean) | authenticated | EXECUTE |
| public.set_require_admin_mfa_flag(_enabled boolean) | service_role | EXECUTE |
| public.sistema_saude_atual() | authenticated | EXECUTE |
| public.sistema_saude_atual() | service_role | EXECUTE |
| public.sla_autotune_blocked_streaks() | authenticated | EXECUTE |
| public.sla_autotune_blocked_streaks() | service_role | EXECUTE |
| public.sla_compliance_stats(p_hours integer) | authenticated | EXECUTE |
| public.sla_compliance_stats(p_hours integer) | service_role | EXECUTE |
| public.sla_deadline(_created_at timestamp with time zone, _sla_seconds integer) | authenticated | EXECUTE |
| public.sla_deadline(_created_at timestamp with time zone, _sla_seconds integer) | service_role | EXECUTE |
| public.sla_recommendations(p_hours integer) | authenticated | EXECUTE |
| public.sla_recommendations(p_hours integer) | service_role | EXECUTE |
| public.source_quality_report(p_start timestamp with time zone, p_end timestamp with time zone, p_bucket text, p_queue text) | authenticated | EXECUTE |
| public.source_quality_report(p_start timestamp with time zone, p_end timestamp with time zone, p_bucket text, p_queue text) | service_role | EXECUTE |
| public.submit_survey_response(_token text, _score integer, _comment text) | anon | EXECUTE |
| public.submit_survey_response(_token text, _score integer, _comment text) | authenticated | EXECUTE |
| public.submit_survey_response(_token text, _score integer, _comment text) | service_role | EXECUTE |
| public.sync_suppression_from_recipient() | authenticated | EXECUTE |
| public.sync_suppression_from_recipient() | service_role | EXECUTE |
| public.system_recovery_health() | service_role | EXECUTE |
| public.tg_mirror_set_updated_at() | service_role | EXECUTE |
| public.touch_api_key(_key_id uuid) | service_role | EXECUTE |
| public.touch_last_known_ip() | authenticated | EXECUTE |
| public.touch_last_known_ip() | service_role | EXECUTE |
| public.transferir_propriedade(p_org uuid, p_novo_dono uuid) | authenticated | EXECUTE |
| public.transferir_propriedade(p_org uuid, p_novo_dono uuid) | service_role | EXECUTE |
| public.treinar_lead_score_modelo(_org_id uuid) | authenticated | EXECUTE |
| public.treinar_lead_score_modelo(_org_id uuid) | service_role | EXECUTE |
| public.trg_companies_ciclo_de_vida() | service_role | EXECUTE |
| public.trg_companies_score_ciclo_de_vida() | service_role | EXECUTE |
| public.trg_deal_ciclo_de_vida() | service_role | EXECUTE |
| public.trg_recipient_ciclo_de_vida() | service_role | EXECUTE |
| public.trg_reuniao_campanha() | service_role | EXECUTE |
| public.trg_scrape_job_webhook() | service_role | EXECUTE |
| public.trg_workflow_run_webhook() | service_role | EXECUTE |
| public.update_automation_steps_updated_at() | authenticated | EXECUTE |
| public.update_automation_steps_updated_at() | service_role | EXECUTE |
| public.update_updated_at_column() | authenticated | EXECUTE |
| public.update_updated_at_column() | service_role | EXECUTE |
| public.validate_api_latency_alert_settings() | authenticated | EXECUTE |
| public.validate_api_latency_alert_settings() | service_role | EXECUTE |
| public.validate_company_rating() | authenticated | EXECUTE |
| public.validate_company_rating() | service_role | EXECUTE |
| public.validate_deal_stage_transition() | service_role | EXECUTE |
| public.validate_dlq_alert_settings() | authenticated | EXECUTE |
| public.validate_dlq_alert_settings() | service_role | EXECUTE |
| public.validate_ipc_score() | authenticated | EXECUTE |
| public.validate_ipc_score() | service_role | EXECUTE |
| public.verificar_crons_parados() | service_role | EXECUTE |
| public.verify_api_key(_key_hash text) | service_role | EXECUTE |
| public.verify_scim_token(p_org_id uuid, p_token text) | service_role | EXECUTE |
| public.web_dlq_health_metrics() | authenticated | EXECUTE |
| public.web_dlq_health_metrics() | service_role | EXECUTE |
| public.webhook_envelope(_contract_version text, _delivery_id uuid, _event text, _data jsonb, _organization_id uuid, _occurred_at timestamp with time zone) | service_role | EXECUTE |
| public.worker_report_batch(_worker text, _size integer) | service_role | EXECUTE |
| public.worker_should_run(_worker text) | service_role | EXECUTE |
| public.workflow_run_aguardando(_run_id uuid) | service_role | EXECUTE |


## Default privileges (aplicam-se a objetos NOVOS)

| schema | owner | tipo | ACL |
|---|---|---|---|
| auth | supabase_auth_admin | functions | postgres=X/supabase_auth_admin, dashboard_user=X/supabase_auth_admin |
| auth | supabase_auth_admin | sequences | postgres=rwU/supabase_auth_admin, dashboard_user=rwU/supabase_auth_admin |
| auth | supabase_auth_admin | tables | postgres=arwdDxtm/supabase_auth_admin, dashboard_user=arwdDxtm/supabase_auth_admin |
| cron | supabase_admin | functions | postgres=X*/supabase_admin |
| cron | supabase_admin | sequences | postgres=r*w*U*/supabase_admin |
| cron | supabase_admin | tables | postgres=a*r*w*d*D*x*t*m*/supabase_admin |
| extensions | supabase_admin | functions | postgres=X*/supabase_admin |
| extensions | supabase_admin | sequences | postgres=r*w*U*/supabase_admin |
| extensions | supabase_admin | tables | postgres=a*r*w*d*D*x*t*m*/supabase_admin |
| graphql | supabase_admin | functions | postgres=X/supabase_admin, anon=X/supabase_admin, authenticated=X/supabase_admin, service_role=X/supabase_admin |
| graphql | supabase_admin | sequences | postgres=rwU/supabase_admin, anon=rwU/supabase_admin, authenticated=rwU/supabase_admin, service_role=rwU/supabase_admin |
| graphql | supabase_admin | tables | postgres=arwdDxtm/supabase_admin, anon=arwdDxtm/supabase_admin, authenticated=arwdDxtm/supabase_admin, service_role=arwdDxtm/supabase_admin |
| graphql_public | supabase_admin | functions | postgres=X/supabase_admin, anon=X/supabase_admin, authenticated=X/supabase_admin, service_role=X/supabase_admin |
| graphql_public | supabase_admin | sequences | postgres=rwU/supabase_admin, anon=rwU/supabase_admin, authenticated=rwU/supabase_admin, service_role=rwU/supabase_admin |
| graphql_public | supabase_admin | tables | postgres=arwdDxtm/supabase_admin, anon=arwdDxtm/supabase_admin, authenticated=arwdDxtm/supabase_admin, service_role=arwdDxtm/supabase_admin |
| public | postgres | functions | service_role=X/postgres |
| public | postgres | sequences | authenticated=rU/postgres |
| public | postgres | tables | authenticated=arwd/postgres, ci_guards_ro=r/postgres, mcp_leitor=r/postgres |
| realtime | supabase_admin | functions | postgres=X/supabase_admin, dashboard_user=X/supabase_admin |
| realtime | supabase_admin | sequences | postgres=rwU/supabase_admin, dashboard_user=rwU/supabase_admin |
| realtime | supabase_admin | tables | postgres=a*r*wdDxtm/supabase_admin, dashboard_user=arwdDxtm/supabase_admin |
| storage | postgres | functions | postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres |
| storage | postgres | sequences | postgres=rwU/postgres, anon=rwU/postgres, authenticated=rwU/postgres, service_role=rwU/postgres |
| storage | postgres | tables | postgres=arwdDxtm/postgres, anon=arwdDxtm/postgres, authenticated=arwdDxtm/postgres, service_role=arwdDxtm/postgres |
