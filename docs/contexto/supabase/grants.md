# Grants


Roles da API: `anon` (sem login), `authenticated` (logado), `service_role` (bypass RLS). Grants de sistema (postgres, supabase_*) omitidos.

## Tabelas e views

| objeto | role | privilégios |
|---|---|---|
| public.account_deletion_requests | authenticated | SELECT |
| public.account_deletion_requests | ci_guards_ro | SELECT |
| public.account_deletion_requests | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.agent_chat_messages | anon | SELECT |
| public.agent_chat_messages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.agent_chat_messages | ci_guards_ro | SELECT |
| public.agent_chat_messages | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_keys | anon | SELECT |
| public.api_keys | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_keys | ci_guards_ro | SELECT |
| public.api_keys | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_alert_history | anon | SELECT |
| public.api_latency_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_alert_history | ci_guards_ro | SELECT |
| public.api_latency_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_alert_settings | anon | SELECT |
| public.api_latency_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_alert_settings | ci_guards_ro | SELECT |
| public.api_latency_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_snapshots | anon | SELECT |
| public.api_latency_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_latency_snapshots | ci_guards_ro | SELECT |
| public.api_latency_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.api_org_rate_limits | ci_guards_ro | SELECT |
| public.api_org_rate_limits | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.api_rate_limits | authenticated | SELECT |
| public.api_rate_limits | ci_guards_ro | SELECT |
| public.api_rate_limits | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.api_request_logs | anon | SELECT |
| public.api_request_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_request_logs | ci_guards_ro | SELECT |
| public.api_request_logs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.apollo_rate_state | anon | SELECT |
| public.apollo_rate_state | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.apollo_rate_state | ci_guards_ro | SELECT |
| public.apollo_rate_state | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.apollo_search_cache | anon | SELECT |
| public.apollo_search_cache | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.apollo_search_cache | ci_guards_ro | SELECT |
| public.apollo_search_cache | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.audit_logs | anon | SELECT |
| public.audit_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.audit_logs | ci_guards_ro | SELECT |
| public.audit_logs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.auth_rate_limits | anon | SELECT |
| public.auth_rate_limits | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.auth_rate_limits | ci_guards_ro | SELECT |
| public.auth_rate_limits | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.automation_alerts | anon | SELECT |
| public.automation_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.automation_alerts | ci_guards_ro | SELECT |
| public.automation_alerts | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.automation_execution_logs | anon | SELECT |
| public.automation_execution_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.automation_execution_logs | ci_guards_ro | SELECT |
| public.automation_execution_logs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.automation_steps | anon | SELECT |
| public.automation_steps | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.automation_steps | ci_guards_ro | SELECT |
| public.automation_steps | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.bulk_imports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.bulk_imports | ci_guards_ro | SELECT |
| public.bulk_imports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.campaign_events | anon | SELECT |
| public.campaign_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_events | ci_guards_ro | SELECT |
| public.campaign_events | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_messages | anon | SELECT |
| public.campaign_messages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_messages | ci_guards_ro | SELECT |
| public.campaign_messages | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_recipients | anon | SELECT |
| public.campaign_recipients | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_recipients | ci_guards_ro | SELECT |
| public.campaign_recipients | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_replies | anon | SELECT |
| public.campaign_replies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_replies | ci_guards_ro | SELECT |
| public.campaign_replies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_warmup_state | authenticated | SELECT |
| public.campaign_warmup_state | ci_guards_ro | SELECT |
| public.campaign_warmup_state | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.campaigns | anon | SELECT |
| public.campaigns | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaigns | ci_guards_ro | SELECT |
| public.campaigns | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.changelog_entries | authenticated | SELECT |
| public.changelog_entries | ci_guards_ro | SELECT |
| public.changelog_entries | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.circuit_breaker_alert_history | anon | SELECT |
| public.circuit_breaker_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_alert_history | ci_guards_ro | SELECT |
| public.circuit_breaker_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_alert_settings | anon | SELECT |
| public.circuit_breaker_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_alert_settings | ci_guards_ro | SELECT |
| public.circuit_breaker_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_snapshots | anon | SELECT |
| public.circuit_breaker_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_snapshots | ci_guards_ro | SELECT |
| public.circuit_breaker_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breakers | anon | SELECT |
| public.circuit_breakers | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breakers | ci_guards_ro | SELECT |
| public.circuit_breakers | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.client_error_reports | ci_guards_ro | SELECT |
| public.client_error_reports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cnpj_enrich_cache | anon | SELECT |
| public.cnpj_enrich_cache | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_cache | ci_guards_ro | SELECT |
| public.cnpj_enrich_cache | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_queue | anon | SELECT |
| public.cnpj_enrich_queue | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_queue | ci_guards_ro | SELECT |
| public.cnpj_enrich_queue | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_rate_state | anon | SELECT |
| public.cnpj_enrich_rate_state | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cnpj_enrich_rate_state | ci_guards_ro | SELECT |
| public.cnpj_enrich_rate_state | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.companies | anon | SELECT |
| public.companies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.companies | ci_guards_ro | SELECT |
| public.companies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.company_reviews | anon | SELECT |
| public.company_reviews | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.company_reviews | ci_guards_ro | SELECT |
| public.company_reviews | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.cron_http_archive | ci_guards_ro | SELECT |
| public.cron_http_archive | service_role | SELECT |
| public.cron_job_esperado | ci_guards_ro | SELECT |
| public.cron_job_esperado | service_role | SELECT |
| public.dashboard_layouts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dashboard_layouts | ci_guards_ro | SELECT |
| public.dashboard_layouts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.data_subject_requests | authenticated | INSERT, SELECT, UPDATE |
| public.data_subject_requests | ci_guards_ro | SELECT |
| public.db_health_snapshots | anon | SELECT |
| public.db_health_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.db_health_snapshots | ci_guards_ro | SELECT |
| public.db_health_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.deal_activities | anon | SELECT |
| public.deal_activities | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_activities | ci_guards_ro | SELECT |
| public.deal_activities | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.deal_lost_reason_stats | authenticated | SELECT |
| public.deal_lost_reason_stats | ci_guards_ro | SELECT |
| public.deal_lost_reason_stats | service_role | SELECT |
| public.deal_lost_reasons | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_lost_reasons | ci_guards_ro | SELECT |
| public.deal_lost_reasons | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_predictions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_predictions | ci_guards_ro | SELECT |
| public.deal_predictions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_stages | anon | SELECT |
| public.deal_stages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_stages | ci_guards_ro | SELECT |
| public.deal_stages | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.deal_tasks | anon | SELECT |
| public.deal_tasks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_tasks | ci_guards_ro | SELECT |
| public.deal_tasks | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.deals | anon | SELECT |
| public.deals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deals | ci_guards_ro | SELECT |
| public.deals | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_alert_history | anon | SELECT |
| public.dlq_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_alert_history | ci_guards_ro | SELECT |
| public.dlq_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_alert_settings | anon | SELECT |
| public.dlq_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_alert_settings | ci_guards_ro | SELECT |
| public.dlq_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_health_snapshots | anon | SELECT |
| public.dlq_health_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dlq_health_snapshots | ci_guards_ro | SELECT |
| public.dlq_health_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.email_accounts | anon | SELECT |
| public.email_accounts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_accounts | ci_guards_ro | SELECT |
| public.email_accounts | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.email_suppressions | anon | SELECT |
| public.email_suppressions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_suppressions | ci_guards_ro | SELECT |
| public.email_suppressions | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.email_sync_log | anon | SELECT |
| public.email_sync_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_sync_log | ci_guards_ro | SELECT |
| public.email_sync_log | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.email_template_stats | authenticated | SELECT |
| public.email_template_stats | ci_guards_ro | SELECT |
| public.email_template_stats | service_role | SELECT |
| public.email_templates | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_templates | ci_guards_ro | SELECT |
| public.email_templates | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.feature_flags | anon | SELECT |
| public.feature_flags | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.feature_flags | ci_guards_ro | SELECT |
| public.feature_flags | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.health_checks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.health_checks | ci_guards_ro | SELECT |
| public.health_checks | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.idempotency_keys | anon | SELECT |
| public.idempotency_keys | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.idempotency_keys | ci_guards_ro | SELECT |
| public.idempotency_keys | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.incidents | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.incidents | ci_guards_ro | SELECT |
| public.incidents | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.instagram_scrape_dead_letter | anon | SELECT |
| public.instagram_scrape_dead_letter | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_dead_letter | ci_guards_ro | SELECT |
| public.instagram_scrape_dead_letter | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_queue | anon | SELECT |
| public.instagram_scrape_queue | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_queue | ci_guards_ro | SELECT |
| public.instagram_scrape_queue | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_results | anon | SELECT |
| public.instagram_scrape_results | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.instagram_scrape_results | ci_guards_ro | SELECT |
| public.instagram_scrape_results | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.intent_signals | anon | SELECT |
| public.intent_signals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.intent_signals | ci_guards_ro | SELECT |
| public.intent_signals | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.ip_allowlist | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ip_allowlist | ci_guards_ro | SELECT |
| public.ip_allowlist | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.ipc_config | anon | SELECT |
| public.ipc_config | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ipc_config | ci_guards_ro | SELECT |
| public.ipc_config | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.job_exports | anon | SELECT |
| public.job_exports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.job_exports | ci_guards_ro | SELECT |
| public.job_exports | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.lead_scores | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_scores | ci_guards_ro | SELECT |
| public.lead_scores | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lusha_contacts | anon | SELECT |
| public.lusha_contacts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_contacts | ci_guards_ro | SELECT |
| public.lusha_contacts | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_credit_usage_log | anon | SELECT |
| public.lusha_credit_usage_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_credit_usage_log | ci_guards_ro | SELECT |
| public.lusha_credit_usage_log | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_dm_search_history | anon | SELECT |
| public.lusha_dm_search_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_dm_search_history | ci_guards_ro | SELECT |
| public.lusha_dm_search_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_search_sessions | anon | SELECT |
| public.lusha_search_sessions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lusha_search_sessions | ci_guards_ro | SELECT |
| public.lusha_search_sessions | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.next_best_actions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.next_best_actions | ci_guards_ro | SELECT |
| public.next_best_actions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.notifications | anon | SELECT |
| public.notifications | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.notifications | ci_guards_ro | SELECT |
| public.notifications | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.oauth_sandbox_snapshots | anon | SELECT |
| public.oauth_sandbox_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.oauth_sandbox_snapshots | ci_guards_ro | SELECT |
| public.oauth_sandbox_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.oauth_state_nonces | ci_guards_ro | SELECT |
| public.oauth_state_nonces | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.oracle_rate_limits | anon | SELECT |
| public.oracle_rate_limits | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.oracle_rate_limits | ci_guards_ro | SELECT |
| public.oracle_rate_limits | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.oracle_v2_health | ci_guards_ro | SELECT |
| public.org_credit_budgets | authenticated | SELECT |
| public.org_credit_budgets | ci_guards_ro | SELECT |
| public.org_credit_budgets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.org_function_rate_limits | ci_guards_ro | SELECT |
| public.org_function_rate_limits | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.org_integrations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_integrations | ci_guards_ro | SELECT |
| public.org_integrations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.org_leaderboard | authenticated | SELECT |
| public.org_leaderboard | ci_guards_ro | SELECT |
| public.org_leaderboard | service_role | SELECT |
| public.org_proxies | anon | SELECT |
| public.org_proxies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_proxies | ci_guards_ro | SELECT |
| public.org_proxies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.org_retry_policies | anon | SELECT |
| public.org_retry_policies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_retry_policies | ci_guards_ro | SELECT |
| public.org_retry_policies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.org_scrape_rate_limits | anon | SELECT |
| public.org_scrape_rate_limits | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_scrape_rate_limits | ci_guards_ro | SELECT |
| public.org_scrape_rate_limits | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.org_violation_alert_settings | anon | SELECT |
| public.org_violation_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_violation_alert_settings | ci_guards_ro | SELECT |
| public.org_violation_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.org_violation_alerts | anon | SELECT |
| public.org_violation_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.org_violation_alerts | ci_guards_ro | SELECT |
| public.org_violation_alerts | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.organization_invites | anon | SELECT |
| public.organization_invites | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.organization_invites | ci_guards_ro | SELECT |
| public.organization_invites | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.organization_members | anon | SELECT |
| public.organization_members | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.organization_members | ci_guards_ro | SELECT |
| public.organization_members | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.organizations | anon | SELECT |
| public.organizations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.organizations | ci_guards_ro | SELECT |
| public.organizations | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.partition_advisories | anon | SELECT |
| public.partition_advisories | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.partition_advisories | ci_guards_ro | SELECT |
| public.partition_advisories | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.partition_policies | anon | SELECT |
| public.partition_policies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.partition_policies | ci_guards_ro | SELECT |
| public.partition_policies | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.pg_net_health_snapshots | anon | SELECT |
| public.pg_net_health_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pg_net_health_snapshots | ci_guards_ro | SELECT |
| public.pg_net_health_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.pii_redaction_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pii_redaction_rules | ci_guards_ro | SELECT |
| public.places_api_usage | anon | SELECT |
| public.places_api_usage | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.places_api_usage | ci_guards_ro | SELECT |
| public.places_api_usage | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.profiles | anon | SELECT |
| public.profiles | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.profiles | ci_guards_ro | SELECT |
| public.profiles | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.qa_ingest_tokens | ci_guards_ro | SELECT |
| public.qa_ingest_tokens | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.qa_reaper_runs | anon | SELECT |
| public.qa_reaper_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.qa_reaper_runs | ci_guards_ro | SELECT |
| public.qa_reaper_runs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.qa_test_runs | anon | SELECT |
| public.qa_test_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.qa_test_runs | ci_guards_ro | SELECT |
| public.qa_test_runs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.queue_sla_defaults | anon | SELECT |
| public.queue_sla_defaults | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.queue_sla_defaults | ci_guards_ro | SELECT |
| public.queue_sla_defaults | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.queue_sla_history | anon | SELECT |
| public.queue_sla_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.queue_sla_history | ci_guards_ro | SELECT |
| public.queue_sla_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.reaper_alert_history | anon | SELECT |
| public.reaper_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.reaper_alert_history | ci_guards_ro | SELECT |
| public.reaper_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.reaper_alert_settings | anon | SELECT |
| public.reaper_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.reaper_alert_settings | ci_guards_ro | SELECT |
| public.reaper_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.retry_policy_advisories | anon | SELECT |
| public.retry_policy_advisories | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.retry_policy_advisories | ci_guards_ro | SELECT |
| public.retry_policy_advisories | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.robots_cache | anon | SELECT |
| public.robots_cache | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.robots_cache | ci_guards_ro | SELECT |
| public.robots_cache | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.role_permissions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.role_permissions | ci_guards_ro | SELECT |
| public.role_permissions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_goal_progress | authenticated | SELECT |
| public.sales_goal_progress | ci_guards_ro | SELECT |
| public.sales_goal_progress | service_role | SELECT |
| public.sales_goals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sales_goals | ci_guards_ro | SELECT |
| public.sales_goals | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_goals_detailed | authenticated | SELECT |
| public.sales_goals_detailed | ci_guards_ro | SELECT |
| public.sales_goals_detailed | service_role | SELECT |
| public.satisfaction_responses | authenticated | DELETE, INSERT, SELECT |
| public.satisfaction_responses | ci_guards_ro | SELECT |
| public.satisfaction_responses | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.satisfaction_stats | authenticated | SELECT |
| public.satisfaction_stats | ci_guards_ro | SELECT |
| public.satisfaction_stats | service_role | SELECT |
| public.satisfaction_surveys | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.satisfaction_surveys | ci_guards_ro | SELECT |
| public.satisfaction_surveys | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.scheduled_report_runs | authenticated | SELECT |
| public.scheduled_report_runs | ci_guards_ro | SELECT |
| public.scheduled_report_runs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.scheduled_reports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scheduled_reports | ci_guards_ro | SELECT |
| public.scheduled_reports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.scrape_dead_letter | anon | SELECT |
| public.scrape_dead_letter | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_dead_letter | ci_guards_ro | SELECT |
| public.scrape_dead_letter | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_jobs | anon | SELECT |
| public.scrape_jobs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_jobs | ci_guards_ro | SELECT |
| public.scrape_jobs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_queue | anon | SELECT |
| public.scrape_queue | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_queue | ci_guards_ro | SELECT |
| public.scrape_queue | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_results | anon | SELECT |
| public.scrape_results | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_results | ci_guards_ro | SELECT |
| public.scrape_results | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_worker_state | anon | SELECT |
| public.scrape_worker_state | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scrape_worker_state | ci_guards_ro | SELECT |
| public.scrape_worker_state | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.sla_alert_history | anon | SELECT |
| public.sla_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sla_alert_history | ci_guards_ro | SELECT |
| public.sla_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.sla_alert_settings | anon | SELECT |
| public.sla_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sla_alert_settings | ci_guards_ro | SELECT |
| public.sla_alert_settings | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.sla_autotune_runs | anon | SELECT |
| public.sla_autotune_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sla_autotune_runs | ci_guards_ro | SELECT |
| public.sla_autotune_runs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.sla_snapshots | anon | SELECT |
| public.sla_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sla_snapshots | ci_guards_ro | SELECT |
| public.sla_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.stakeholders | anon | SELECT |
| public.stakeholders | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.stakeholders | ci_guards_ro | SELECT |
| public.stakeholders | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.user_roles | anon | SELECT |
| public.user_roles | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.user_roles | ci_guards_ro | SELECT |
| public.user_roles | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.v_extensions_audit | authenticated | SELECT |
| public.v_extensions_audit | ci_guards_ro | SELECT |
| public.v_extensions_audit | service_role | SELECT |
| public.v_lusha_cache_stats | ci_guards_ro | SELECT |
| public.v_lux_enrichment_health | ci_guards_ro | SELECT |
| public.v_sec_definer_anon_grants | authenticated | SELECT |
| public.v_sec_definer_anon_grants | ci_guards_ro | SELECT |
| public.v_sec_definer_anon_grants | service_role | SELECT |
| public.vault_cookie_alert_history | anon | SELECT |
| public.vault_cookie_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.vault_cookie_alert_history | ci_guards_ro | SELECT |
| public.vault_cookie_alert_history | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.vault_cookie_snapshots | anon | SELECT |
| public.vault_cookie_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.vault_cookie_snapshots | ci_guards_ro | SELECT |
| public.vault_cookie_snapshots | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.warmup_profiles | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.warmup_profiles | ci_guards_ro | SELECT |
| public.warmup_profiles | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.web_scrape_dead_letter | anon | SELECT |
| public.web_scrape_dead_letter | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_dead_letter | ci_guards_ro | SELECT |
| public.web_scrape_dead_letter | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_queue | anon | SELECT |
| public.web_scrape_queue | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_queue | ci_guards_ro | SELECT |
| public.web_scrape_queue | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_results | anon | SELECT |
| public.web_scrape_results | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.web_scrape_results | ci_guards_ro | SELECT |
| public.web_scrape_results | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.webhook_deliveries | anon | SELECT |
| public.webhook_deliveries | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webhook_deliveries | ci_guards_ro | SELECT |
| public.webhook_deliveries | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.webhooks | anon | SELECT |
| public.webhooks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webhooks | ci_guards_ro | SELECT |
| public.webhooks | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.workflow_run_events | authenticated | SELECT |
| public.workflow_run_events | ci_guards_ro | SELECT |
| public.workflow_run_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.workflow_runs | anon | SELECT |
| public.workflow_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.workflow_runs | ci_guards_ro | SELECT |
| public.workflow_runs | service_role | DELETE, INSERT, SELECT, UPDATE |
| public.workflows | anon | SELECT |
| public.workflows | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.workflows | ci_guards_ro | SELECT |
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

_nenhum_


## Sequences (roles da API)

_nenhum_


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
| public | postgres | tables | ci_guards_ro=r/postgres |
| realtime | supabase_admin | functions | postgres=X/supabase_admin, dashboard_user=X/supabase_admin |
| realtime | supabase_admin | sequences | postgres=rwU/supabase_admin, dashboard_user=rwU/supabase_admin |
| realtime | supabase_admin | tables | postgres=a*r*wdDxtm/supabase_admin, dashboard_user=arwdDxtm/supabase_admin |
| storage | postgres | functions | postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres |
| storage | postgres | sequences | postgres=rwU/postgres, anon=rwU/postgres, authenticated=rwU/postgres, service_role=rwU/postgres |
| storage | postgres | tables | postgres=arwdDxtm/postgres, anon=arwdDxtm/postgres, authenticated=arwdDxtm/postgres, service_role=arwdDxtm/postgres |
