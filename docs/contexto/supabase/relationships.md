# Relacionamentos (chaves estrangeiras)


| de | colunas | para | colunas | on delete | on update |
|---|---|---|---|---|---|
| public.agent_chat_messages | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.api_keys | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.api_latency_alert_history | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.api_latency_alert_settings | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.api_latency_snapshots | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.api_org_rate_limits | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.api_rate_limits | api_key_id | public.api_keys | id | CASCADE | NO ACTION |
| public.api_request_logs | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.audit_log_stream_deliveries | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.audit_log_stream_deliveries | stream_id | public.audit_log_streams | id | CASCADE | NO ACTION |
| public.audit_log_streams | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.audit_logs | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.automation_alerts | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.automation_alerts | user_id | auth.users | id | CASCADE | NO ACTION |
| public.automation_execution_logs | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.automation_steps | job_id | public.scrape_jobs | id | CASCADE | NO ACTION |
| public.automation_steps | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.automation_steps | run_id | public.workflow_runs | id | CASCADE | NO ACTION |
| public.bi_embed_tokens | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.bulk_imports | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.campaign_events | campaign_id | public.campaigns | id | CASCADE | NO ACTION |
| public.campaign_events | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.campaign_events | recipient_id | public.campaign_recipients | id | CASCADE | NO ACTION |
| public.campaign_meetings | campaign_id | public.campaigns | id | CASCADE | NO ACTION |
| public.campaign_meetings | company_id | public.companies | id | CASCADE | NO ACTION |
| public.campaign_meetings | deal_id | public.deals | id | SET NULL | NO ACTION |
| public.campaign_meetings | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.campaign_messages | campaign_id | public.campaigns | id | CASCADE | NO ACTION |
| public.campaign_messages | email_account_id | public.email_accounts | id | SET NULL | NO ACTION |
| public.campaign_messages | message_log_id | public.message_logs | id | SET NULL | NO ACTION |
| public.campaign_messages | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.campaign_messages | recipient_id | public.campaign_recipients | id | CASCADE | NO ACTION |
| public.campaign_recipients | campaign_id | public.campaigns | id | CASCADE | NO ACTION |
| public.campaign_recipients | company_id | public.companies | id | SET NULL | NO ACTION |
| public.campaign_recipients | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.campaign_recipients | stakeholder_id | public.stakeholders | id | SET NULL | NO ACTION |
| public.campaign_replies | campaign_id | public.campaigns | id | CASCADE | NO ACTION |
| public.campaign_replies | email_account_id | public.email_accounts | id | SET NULL | NO ACTION |
| public.campaign_replies | message_id | public.campaign_messages | id | SET NULL | NO ACTION |
| public.campaign_replies | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.campaign_replies | recipient_id | public.campaign_recipients | id | CASCADE | NO ACTION |
| public.campaign_warmup_state | campaign_id | public.campaigns | id | CASCADE | NO ACTION |
| public.campaign_warmup_state | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.campaigns | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.campaigns | user_id | auth.users | id | CASCADE | NO ACTION |
| public.client_error_reports | organization_id | public.organizations | id | SET NULL | NO ACTION |
| public.companies | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.companies | user_id | auth.users | id | CASCADE | NO ACTION |
| public.company_lifecycle_history | company_id | public.companies | id | CASCADE | NO ACTION |
| public.company_lifecycle_history | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.company_reviews | company_id | public.companies | id | CASCADE | NO ACTION |
| public.company_reviews | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.company_score_history | company_id | public.companies | id | CASCADE | NO ACTION |
| public.company_score_history | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.consent_records | company_id | public.companies | id | SET NULL | NO ACTION |
| public.consent_records | created_by | auth.users | id | SET NULL | NO ACTION |
| public.consent_records | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.consent_records | stakeholder_id | public.stakeholders | id | SET NULL | NO ACTION |
| public.dashboard_layouts | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.data_subject_requests | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.deal_activities | deal_id | public.deals | id | CASCADE | NO ACTION |
| public.deal_activities | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.deal_lost_reasons | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.deal_predictions | deal_id | public.deals | id | CASCADE | NO ACTION |
| public.deal_predictions | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.deal_stages | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.deal_task_calendar_links | email_account_id | public.email_accounts | id | CASCADE | NO ACTION |
| public.deal_task_calendar_links | task_id | public.deal_tasks | id | CASCADE | NO ACTION |
| public.deal_tasks | assigned_to | auth.users | id | SET NULL | NO ACTION |
| public.deal_tasks | deal_id | public.deals | id | CASCADE | NO ACTION |
| public.deal_tasks | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.deals | company_id | public.companies | id | SET NULL | NO ACTION |
| public.deals | lost_reason_id | public.deal_lost_reasons | id | SET NULL | NO ACTION |
| public.deals | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.deals | stage_id | public.deal_stages | id | RESTRICT | NO ACTION |
| public.deals | stakeholder_id | public.stakeholders | id | SET NULL | NO ACTION |
| public.dlq_alert_history | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.dlq_alert_settings | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.dlq_health_snapshots | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.email_accounts | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.email_suppressions | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.email_suppressions | source_campaign_id | public.campaigns | id | SET NULL | NO ACTION |
| public.email_sync_log | email_account_id | public.email_accounts | id | CASCADE | NO ACTION |
| public.email_sync_log | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.email_templates | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.enrichment_provider_pricing | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.enrichment_provider_runs | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.feature_flags | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.idempotency_keys | user_id | auth.users | id | CASCADE | NO ACTION |
| public.incidents | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.instagram_scrape_dead_letter | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.instagram_scrape_queue | created_by | auth.users | id | SET NULL | NO ACTION |
| public.instagram_scrape_queue | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.instagram_scrape_results | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.instagram_scrape_results | queue_id | public.instagram_scrape_queue | id | CASCADE | NO ACTION |
| public.intent_signals | company_id | public.companies | id | CASCADE | NO ACTION |
| public.intent_signals | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.intent_signals | user_id | auth.users | id | CASCADE | NO ACTION |
| public.ip_allowlist | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.ipc_config | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.ipc_config | user_id | auth.users | id | CASCADE | NO ACTION |
| public.job_exports | job_id | public.scrape_jobs | id | CASCADE | NO ACTION |
| public.job_exports | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.job_exports | user_id | auth.users | id | CASCADE | NO ACTION |
| public.lead_score_models | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.lead_scores | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.lead_scores | stakeholder_id | public.stakeholders | id | CASCADE | NO ACTION |
| public.login_attempts | user_id | auth.users | id | SET NULL | NO ACTION |
| public.lusha_contacts | company_id | public.companies | id | SET NULL | NO ACTION |
| public.lusha_contacts | crm_card_id | public.deals | id | SET NULL | NO ACTION |
| public.lusha_contacts | crm_contact_id | public.stakeholders | id | SET NULL | NO ACTION |
| public.lusha_contacts | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.lusha_contacts | session_id | public.lusha_search_sessions | id | SET NULL | NO ACTION |
| public.lusha_contacts | stakeholder_id | public.stakeholders | id | SET NULL | NO ACTION |
| public.lusha_credit_usage_log | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.lusha_dm_search_history | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.lusha_dm_search_history | user_id | auth.users | id | CASCADE | NO ACTION |
| public.lusha_search_sessions | company_id | public.companies | id | SET NULL | NO ACTION |
| public.lusha_search_sessions | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.message_channels | created_by | auth.users | id | SET NULL | NO ACTION |
| public.message_channels | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.message_logs | channel_id | public.message_channels | id | SET NULL | NO ACTION |
| public.message_logs | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.message_logs | user_id | auth.users | id | SET NULL | NO ACTION |
| public.mirror_carriers | origin_key | public.mirror_origins | key | NO ACTION | NO ACTION |
| public.mirror_contacts | origin_key | public.mirror_origins | key | NO ACTION | NO ACTION |
| public.mirror_employees | origin_key | public.mirror_origins | key | NO ACTION | NO ACTION |
| public.mirror_suppliers | origin_key | public.mirror_origins | key | NO ACTION | NO ACTION |
| public.next_best_actions | deal_id | public.deals | id | CASCADE | NO ACTION |
| public.next_best_actions | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.next_best_actions | stakeholder_id | public.stakeholders | id | SET NULL | NO ACTION |
| public.notifications | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.notifications | user_id | auth.users | id | CASCADE | NO ACTION |
| public.oauth_sandbox_snapshots | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.oauth_state_nonces | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.oauth_state_nonces | user_id | auth.users | id | CASCADE | NO ACTION |
| public.oracle_rate_limits | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.org_credit_budgets | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.org_integrations | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.org_proxies | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.org_retry_policies | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.org_retry_policies | source_advisory_id | public.retry_policy_advisories | id | SET NULL | NO ACTION |
| public.org_retry_policies | updated_by | auth.users | id | NO ACTION | NO ACTION |
| public.org_scrape_rate_limits | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.org_violation_alert_settings | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.org_violation_alerts | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.organization_invites | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.organization_members | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.organization_members | user_id | auth.users | id | CASCADE | NO ACTION |
| public.organizations | plan_id | public.plans | id | SET NULL | NO ACTION |
| public.partition_advisories | policy_id | public.partition_policies | id | SET NULL | NO ACTION |
| public.pii_redaction_rules | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.places_api_usage | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.profiles | id | auth.users | id | CASCADE | NO ACTION |
| public.push_subscriptions | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.push_subscriptions | user_id | auth.users | id | CASCADE | NO ACTION |
| public.qa_ingest_tokens | created_by | auth.users | id | SET NULL | NO ACTION |
| public.retry_policy_advisories | applied_by | auth.users | id | NO ACTION | NO ACTION |
| public.retry_policy_advisories | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.retry_policy_advisories | rolled_back_by | auth.users | id | NO ACTION | NO ACTION |
| public.role_permissions | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.sales_goals | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.satisfaction_responses | company_id | public.companies | id | SET NULL | NO ACTION |
| public.satisfaction_responses | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.satisfaction_responses | survey_id | public.satisfaction_surveys | id | CASCADE | NO ACTION |
| public.satisfaction_surveys | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.scheduled_report_runs | report_id | public.scheduled_reports | id | CASCADE | NO ACTION |
| public.scheduled_reports | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.scrape_dead_letter | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.scrape_jobs | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.scrape_jobs | user_id | auth.users | id | CASCADE | NO ACTION |
| public.scrape_queue | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.scrape_queue | scrape_job_id | public.scrape_jobs | id | SET NULL | NO ACTION |
| public.scrape_results | company_id | public.companies | id | SET NULL | NO ACTION |
| public.scrape_results | job_id | public.scrape_jobs | id | CASCADE | NO ACTION |
| public.scrape_results | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.scrape_results | user_id | auth.users | id | CASCADE | NO ACTION |
| public.stakeholders | company_id | public.companies | id | CASCADE | NO ACTION |
| public.stakeholders | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.stakeholders | user_id | auth.users | id | CASCADE | NO ACTION |
| public.team_members | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.team_members | team_id | public.teams | id | CASCADE | NO ACTION |
| public.teams | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.user_roles | user_id | auth.users | id | CASCADE | NO ACTION |
| public.warmup_profiles | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.web_scrape_dead_letter | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.web_scrape_queue | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.web_scrape_results | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.web_scrape_results | queue_task_id | public.web_scrape_queue | id | SET NULL | NO ACTION |
| public.webhook_deliveries | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.webhook_deliveries | webhook_id | public.webhooks | id | CASCADE | NO ACTION |
| public.webhooks | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.workflow_run_events | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.workflow_run_events | run_id | public.workflow_runs | id | CASCADE | NO ACTION |
| public.workflow_runs | organization_id | public.organizations | id | CASCADE | NO ACTION |
| public.workflow_runs | user_id | auth.users | id | CASCADE | NO ACTION |
| public.workflow_runs | workflow_id | public.workflows | id | CASCADE | NO ACTION |
| public.workflows | organization_id | public.organizations | id | RESTRICT | NO ACTION |
| public.workflows | user_id | auth.users | id | CASCADE | NO ACTION |


_Diagrama omitido: mais de 120 tabelas._
