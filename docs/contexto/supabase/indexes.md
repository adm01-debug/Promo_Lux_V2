# Índices

Uso e tamanho em `stats.md`.

| tabela | índice | método | colunas | único | válido | predicado |
|---|---|---|---|---|---|---|
| _mcp_audit_test.t1 | t1_pkey | btree | id | sim | sim |  |
| _v3_audit.main | main_pkey | btree | id | sim | sim |  |
| public.account_deletion_requests | account_deletion_requests_pkey | btree | id | sim | sim |  |
| public.account_deletion_requests | idx_account_deletion_requests_due | btree | status, due_at | não | sim |  |
| public.account_deletion_requests | idx_account_deletion_requests_pendente | btree | user_id | sim | sim | `(status = 'pending'::text)` |
| public.agent_chat_messages | agent_chat_messages_pkey | btree | id | sim | sim |  |
| public.agent_chat_messages | idx_agent_chat_org | btree | organization_id | não | sim |  |
| public.api_keys | api_keys_key_hash_key | btree | key_hash | sim | sim |  |
| public.api_keys | api_keys_pkey | btree | id | sim | sim |  |
| public.api_keys | idx_api_keys_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` |
| public.api_keys | idx_api_keys_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` |
| public.api_keys | idx_api_keys_org | btree | organization_id | não | sim |  |
| public.api_keys | idx_api_keys_user | btree | user_id | não | sim |  |
| public.api_latency_alert_history | api_latency_alert_history_pkey | btree | id | sim | sim |  |
| public.api_latency_alert_history | idx_api_latency_alert_history_org_time | btree | organization_id, created_at | não | sim |  |
| public.api_latency_alert_settings | api_latency_alert_settings_pkey | btree | organization_id | sim | sim |  |
| public.api_latency_snapshots | api_latency_snapshots_pkey | btree | id | sim | sim |  |
| public.api_latency_snapshots | idx_api_latency_snapshots_org_path_time | btree | organization_id, path, captured_at | não | sim |  |
| public.api_latency_snapshots | idx_api_latency_snapshots_org_time | btree | organization_id, captured_at | não | sim |  |
| public.api_org_rate_limits | api_org_rate_limits_pkey | btree | id | sim | sim |  |
| public.api_org_rate_limits | api_org_rate_limits_window_key | btree | organization_id, window_start | sim | sim |  |
| public.api_rate_limits | api_rate_limits_api_key_id_window_start_key | btree | api_key_id, window_start | sim | sim |  |
| public.api_rate_limits | api_rate_limits_pkey | btree | id | sim | sim |  |
| public.api_request_logs | api_request_logs_pkey | btree | id | sim | sim |  |
| public.api_request_logs | idx_api_request_logs_api_key | btree | api_key_id, created_at | não | sim |  |
| public.api_request_logs | idx_api_request_logs_created | btree | created_at | não | sim |  |
| public.api_request_logs | idx_api_request_logs_created_brin | brin | created_at | não | sim |  |
| public.api_request_logs | idx_api_request_logs_errors | btree | organization_id, status_code, created_at | não | sim | `(status_code >= 400)` |
| public.api_request_logs | idx_api_request_logs_org | btree | organization_id, created_at | não | sim |  |
| public.api_request_logs | idx_api_request_logs_trace | btree | trace_id | não | sim | `(trace_id IS NOT NULL)` |
| public.apollo_rate_state | apollo_rate_state_pkey | btree | bucket | sim | sim |  |
| public.apollo_search_cache | apollo_search_cache_domain_idx | btree | domain | não | sim |  |
| public.apollo_search_cache | apollo_search_cache_expires_idx | btree | expires_at | não | sim |  |
| public.apollo_search_cache | apollo_search_cache_pkey | btree | cache_key | sim | sim |  |
| public.arquivo_de_comandos | arquivo_de_comandos_pkey | btree | comando_md5 | sim | sim |  |
| public.arquivo_de_linhas | arquivo_de_linhas_pkey | btree | id | sim | sim |  |
| public.arquivo_de_linhas | arquivo_de_linhas_tabela_idx | btree | tabela, arquivado_em | não | sim |  |
| public.audit_log_stream_deliveries | audit_log_stream_deliveries_pkey | btree | id | sim | sim |  |
| public.audit_log_stream_deliveries | idx_audit_log_stream_deliveries_org | btree | organization_id, created_at | não | sim |  |
| public.audit_log_stream_deliveries | idx_audit_log_stream_deliveries_stream | btree | stream_id, created_at | não | sim |  |
| public.audit_log_streams | audit_log_streams_pkey | btree | id | sim | sim |  |
| public.audit_log_streams | idx_audit_log_streams_org | btree | organization_id, is_active | não | sim |  |
| public.audit_logs | audit_logs_pkey | btree | id | sim | sim |  |
| public.audit_logs | idx_audit_actor | btree | actor_id, created_at | não | sim |  |
| public.audit_logs | idx_audit_created | btree | created_at | não | sim |  |
| public.audit_logs | idx_audit_logs_created_brin | brin | created_at | não | sim |  |
| public.audit_logs | idx_audit_logs_org_created | btree | organization_id, created_at | não | sim |  |
| public.audit_logs | idx_audit_org_violations | btree | organization_id, created_at | não | sim | `(table_name = '__org_violation'::text)` |
| public.audit_logs | idx_audit_record | btree | table_name, record_id, created_at | não | sim |  |
| public.auth_rate_limits | auth_rate_limits_pkey | btree | id | sim | sim |  |
| public.auth_rate_limits | uq_auth_rate_limits_identifier | btree | identifier | sim | sim |  |
| public.automation_alerts | automation_alerts_pkey | btree | id | sim | sim |  |
| public.automation_alerts | idx_automation_alerts_org | btree | organization_id | não | sim |  |
| public.automation_alerts | idx_automation_alerts_user | btree | user_id | não | sim |  |
| public.automation_execution_logs | automation_execution_logs_pkey | btree | id | sim | sim |  |
| public.automation_execution_logs | idx_autoexec_correlation | btree | correlation_id | não | sim |  |
| public.automation_execution_logs | idx_autoexec_created_brin | brin | created_at | não | sim |  |
| public.automation_execution_logs | idx_autoexec_errors | btree | organization_id, created_at | não | sim | `(level = 'error'::text)` |
| public.automation_execution_logs | idx_autoexec_org_created | btree | organization_id, created_at | não | sim |  |
| public.automation_execution_logs | idx_autoexec_queue_task | btree | queue_task_id | não | sim |  |
| public.automation_execution_logs | idx_autoexec_run | btree | run_id | não | sim |  |
| public.automation_execution_logs | idx_autoexec_scrape_job | btree | scrape_job_id | não | sim |  |
| public.automation_execution_logs | idx_automation_logs_correlation | btree | correlation_id, created_at | não | sim | `(correlation_id IS NOT NULL)` |
| public.automation_execution_logs | idx_automation_logs_source_status_date | btree | source, status, created_at | não | sim |  |
| public.automation_execution_logs | idx_automation_logs_status_created | btree | status, created_at | não | sim | `(status = ANY (ARRAY['failed'::text, 'timeout'::text]))` |
| public.automation_steps | automation_steps_pkey | btree | id | sim | sim |  |
| public.automation_steps | idx_automation_steps_job_id | btree | job_id | não | sim |  |
| public.automation_steps | idx_automation_steps_org_id | btree | organization_id | não | sim |  |
| public.automation_steps | idx_automation_steps_pending | btree | run_id, created_at | não | sim | `(status = ANY (ARRAY['pending'::automation_status, 'running'::automation_status]))` |
| public.automation_steps | idx_automation_steps_run_id | btree | run_id | não | sim |  |
| public.bi_embed_tokens | bi_embed_tokens_pkey | btree | id | sim | sim |  |
| public.bi_embed_tokens | bi_embed_tokens_token_hash_key | btree | token_hash | sim | sim |  |
| public.bi_embed_tokens | idx_bi_embed_tokens_org | btree | organization_id | não | sim | `(deleted_at IS NULL)` |
| public.bulk_imports | bulk_imports_pkey | btree | id | sim | sim |  |
| public.bulk_imports | idx_bulk_imports_org | btree | organization_id, created_at | não | sim |  |
| public.bulk_imports | idx_bulk_imports_user | btree | user_id, created_at | não | sim |  |
| public.campaign_events | campaign_events_pkey | btree | id | sim | sim |  |
| public.campaign_events | idx_campaign_events_campaign | btree | campaign_id | não | sim |  |
| public.campaign_events | idx_campaign_events_campaign_occurred | btree | campaign_id, occurred_at | não | sim |  |
| public.campaign_events | idx_campaign_events_occurred_brin | brin | occurred_at | não | sim |  |
| public.campaign_events | idx_campaign_events_org_occurred | btree | organization_id, occurred_at | não | sim |  |
| public.campaign_events | idx_campaign_events_recipient | btree | recipient_id | não | sim |  |
| public.campaign_events | idx_campaign_events_recipient_type_url_time | btree | recipient_id, event_type, occurred_at | não | sim |  |
| public.campaign_events | idx_campaign_events_type_time | btree | event_type, occurred_at | não | sim |  |
| public.campaign_meetings | campaign_meetings_empresa_unica | btree | company_id, campaign_id | sim | sim |  |
| public.campaign_meetings | campaign_meetings_pkey | btree | id | sim | sim |  |
| public.campaign_meetings | idx_campaign_meetings_campaign_id | btree | campaign_id | não | sim |  |
| public.campaign_meetings | idx_campaign_meetings_deal_id | btree | deal_id | não | sim |  |
| public.campaign_meetings | idx_campaign_meetings_org | btree | organization_id, created_at | não | sim |  |
| public.campaign_messages | campaign_messages_pkey | btree | id | sim | sim |  |
| public.campaign_messages | idx_campaign_messages_campaign | btree | campaign_id | não | sim |  |
| public.campaign_messages | idx_campaign_messages_email_account | btree | email_account_id | não | sim |  |
| public.campaign_messages | idx_campaign_messages_message_log | btree | message_log_id | não | sim | `(message_log_id IS NOT NULL)` |
| public.campaign_messages | idx_campaign_messages_needs_review | btree | campaign_id, created_at | não | sim | `(delivery_status = 'needs_review'::text)` |
| public.campaign_messages | idx_campaign_messages_org_created | btree | organization_id, created_at | não | sim |  |
| public.campaign_messages | idx_campaign_messages_recipient | btree | recipient_id | não | sim |  |
| public.campaign_messages | idx_campaign_messages_recipient_step_unique | btree | recipient_id, step_index | sim | sim |  |
| public.campaign_messages | idx_campaign_messages_rfc | btree | rfc822_message_id | não | sim |  |
| public.campaign_messages | idx_campaign_messages_sending_stuck | btree |  | não | sim | `(delivery_status = 'sending'::text)` |
| public.campaign_messages | idx_campaign_messages_thread | btree | thread_id | não | sim |  |
| public.campaign_recipients | campaign_recipients_pkey | btree | id | sim | sim |  |
| public.campaign_recipients | idx_campaign_recipients_campaign | btree | campaign_id | não | sim |  |
| public.campaign_recipients | idx_campaign_recipients_campaign_stakeholder | btree | campaign_id, stakeholder_id | sim | sim |  |
| public.campaign_recipients | idx_campaign_recipients_campaign_status | btree | campaign_id, status | não | sim |  |
| public.campaign_recipients | idx_campaign_recipients_company | btree | company_id | não | sim |  |
| public.campaign_recipients | idx_campaign_recipients_email | btree | campaign_id, email | não | sim |  |
| public.campaign_recipients | idx_campaign_recipients_next_action | btree | campaign_id, next_action_at | não | sim | `(sequence_completed_at IS NULL)` |
| public.campaign_recipients | idx_campaign_recipients_org | btree | organization_id | não | sim |  |
| public.campaign_recipients | idx_campaign_recipients_personalized_pendente | btree | campaign_id, personalized_step | não | sim | `(personalized_body IS NULL)` |
| public.campaign_recipients | idx_campaign_recipients_stakeholder | btree | stakeholder_id | não | sim |  |
| public.campaign_recipients | idx_campaign_recipients_variant | btree | campaign_id, variant | não | sim |  |
| public.campaign_replies | campaign_replies_pkey | btree | id | sim | sim |  |
| public.campaign_replies | idx_campaign_replies_campaign | btree | campaign_id | não | sim |  |
| public.campaign_replies | idx_campaign_replies_campaign_received | btree | campaign_id, received_at | não | sim |  |
| public.campaign_replies | idx_campaign_replies_email_account | btree | email_account_id | não | sim |  |
| public.campaign_replies | idx_campaign_replies_message | btree | message_id | não | sim |  |
| public.campaign_replies | idx_campaign_replies_org_received | btree | organization_id, received_at | não | sim |  |
| public.campaign_replies | idx_campaign_replies_provider_msg | btree | provider, provider_message_id | sim | sim |  |
| public.campaign_replies | idx_campaign_replies_recipient | btree | recipient_id | não | sim |  |
| public.campaign_warmup_state | campaign_warmup_state_campaign_id_key | btree | campaign_id | sim | sim |  |
| public.campaign_warmup_state | campaign_warmup_state_pkey | btree | id | sim | sim |  |
| public.campaign_warmup_state | idx_campaign_warmup_state_org | btree | organization_id, last_reset_date | não | sim |  |
| public.campaigns | campaigns_pkey | btree | id | sim | sim |  |
| public.campaigns | idx_campaigns_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` |
| public.campaigns | idx_campaigns_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` |
| public.campaigns | idx_campaigns_org | btree | organization_id | não | sim |  |
| public.campaigns | idx_campaigns_user_created | btree | user_id, created_at | não | sim |  |
| public.campaigns | idx_campaigns_user_id | btree | user_id | não | sim |  |
| public.changelog_entries | changelog_entries_pkey | btree | id | sim | sim |  |
| public.changelog_entries | changelog_entries_slug_key | btree | slug | sim | sim |  |
| public.changelog_entries | idx_changelog_published | btree | published_at | não | sim |  |
| public.circuit_breaker_alert_history | circuit_breaker_alert_history_pkey | btree | id | sim | sim |  |
| public.circuit_breaker_alert_history | idx_cb_alert_history_service | btree | service_name, triggered_at | não | sim |  |
| public.circuit_breaker_alert_history | idx_cb_alert_history_triggered | btree | triggered_at | não | sim |  |
| public.circuit_breaker_alert_settings | circuit_breaker_alert_settings_pkey | btree | id | sim | sim |  |
| public.circuit_breaker_snapshots | circuit_breaker_snapshots_pkey | btree | id | sim | sim |  |
| public.circuit_breakers | circuit_breakers_pkey | btree | service_name | sim | sim |  |
| public.client_error_reports | client_error_reports_fingerprint_idx | btree | fingerprint, ocorrido_em | não | sim |  |
| public.client_error_reports | client_error_reports_ocorrido_em_idx | btree | ocorrido_em | não | sim |  |
| public.client_error_reports | client_error_reports_organization_id_idx | btree | organization_id, ocorrido_em | não | sim |  |
| public.client_error_reports | client_error_reports_pkey | btree | id | sim | sim |  |
| public.cnpj_enrich_cache | cnpj_enrich_cache_expires_idx | btree | expires_at | não | sim |  |
| public.cnpj_enrich_cache | cnpj_enrich_cache_pkey | btree | cnpj | sim | sim |  |
| public.cnpj_enrich_queue | cnpj_enrich_queue_cnpj_idx | btree | cnpj | não | sim |  |
| public.cnpj_enrich_queue | cnpj_enrich_queue_due_idx | btree | status, next_retry_at | não | sim | `(status = 'pending'::text)` |
| public.cnpj_enrich_queue | cnpj_enrich_queue_pkey | btree | id | sim | sim |  |
| public.cnpj_enrich_queue | idx_cnpj_queue_processing | btree | updated_at | não | sim | `(status = 'processing'::text)` |
| public.cnpj_enrich_rate_state | cnpj_enrich_rate_state_pkey | btree | source | sim | sim |  |
| public.companies | companies_latlon_idx | btree | latitude, longitude | não | sim | `((latitude IS NOT NULL) AND (longitude IS NOT NULL))` |
| public.companies | companies_org_hubspot_id_idx | btree | organization_id, hubspot_id | não | sim | `(hubspot_id IS NOT NULL)` |
| public.companies | companies_org_pipedrive_id_idx | btree | organization_id, pipedrive_id | não | sim | `(pipedrive_id IS NOT NULL)` |
| public.companies | companies_org_place_id_uk | btree | organization_id, place_id | sim | sim |  |
| public.companies | companies_org_salesforce_id_idx | btree | organization_id, salesforce_id | não | sim | `(salesforce_id IS NOT NULL)` |
| public.companies | companies_pkey | btree | id | sim | sim |  |
| public.companies | companies_rating_idx | btree | rating | não | sim | `(deleted_at IS NULL)` |
| public.companies | companies_review_count_idx | btree | review_count | não | sim | `(deleted_at IS NULL)` |
| public.companies | idx_companies_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` |
| public.companies | idx_companies_created_at | btree | created_at | não | sim |  |
| public.companies | idx_companies_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` |
| public.companies | idx_companies_email_trgm | gin | email | não | sim | `(deleted_at IS NULL)` |
| public.companies | idx_companies_enriched | btree | enriched | não | sim |  |
| public.companies | idx_companies_ipc_score | btree | ipc_score | não | sim |  |
| public.companies | idx_companies_ipc_sector | btree | ipc_score, sector | não | sim |  |
| public.companies | idx_companies_last_news_collect | btree | last_news_collect_at | não | sim | `(deleted_at IS NULL)` |
| public.companies | idx_companies_lifecycle_stage | btree | organization_id, lifecycle_stage | não | sim | `(deleted_at IS NULL)` |
| public.companies | idx_companies_location_trgm | gin | location | não | sim | `(deleted_at IS NULL)` |
| public.companies | idx_companies_name_trgm | gin | name | não | sim | `(deleted_at IS NULL)` |
| public.companies | idx_companies_org | btree | organization_id | não | sim |  |
| public.companies | idx_companies_sector | btree | sector | não | sim |  |
| public.companies | idx_companies_sector_trgm | gin | sector | não | sim | `(deleted_at IS NULL)` |
| public.companies | idx_companies_source | btree | source | não | sim |  |
| public.companies | idx_companies_starred | btree | starred | não | sim |  |
| public.companies | idx_companies_timezone | btree | organization_id, id | não | sim | `(deleted_at IS NULL)` |
| public.companies | idx_companies_user_created | btree | user_id, created_at | não | sim |  |
| public.companies | idx_companies_user_id | btree | user_id | não | sim |  |
| public.companies | idx_companies_user_id_ipc_score | btree | user_id, ipc_score | não | sim |  |
| public.companies | idx_companies_user_source | btree | user_id, source | não | sim |  |
| public.companies | idx_companies_visibility | btree | organization_id, visibility | não | sim | `(deleted_at IS NULL)` |
| public.companies | uq_companies_org_name_source | btree | organization_id, name, source | sim | sim |  |
| public.companies | uq_companies_organization_cnpj | btree | organization_id, cnpj | sim | sim | `(cnpj IS NOT NULL)` |
| public.company_lifecycle_history | company_lifecycle_history_pkey | btree | id | sim | sim |  |
| public.company_lifecycle_history | idx_lifecycle_history_empresa | btree | company_id, created_at | não | sim |  |
| public.company_lifecycle_history | idx_lifecycle_history_org | btree | organization_id, created_at | não | sim |  |
| public.company_reviews | company_reviews_company_idx | btree | company_id, reviewed_at | não | sim |  |
| public.company_reviews | company_reviews_ext_uk | btree | company_id, external_id | sim | sim | `(external_id IS NOT NULL)` |
| public.company_reviews | company_reviews_pkey | btree | id | sim | sim |  |
| public.company_reviews | idx_company_reviews_organization_id | btree | organization_id | não | sim |  |
| public.company_score_history | company_score_history_pkey | btree | id | sim | sim |  |
| public.company_score_history | idx_company_score_history_company | btree | company_id, created_at | não | sim |  |
| public.company_score_history | idx_company_score_history_org | btree | organization_id, created_at | não | sim |  |
| public.consent_records | consent_records_pkey | btree | id | sim | sim |  |
| public.consent_records | idx_consent_records_created_by | btree | created_by | não | sim |  |
| public.consent_records | idx_consent_records_empresa | btree | company_id, created_at | não | sim | `(company_id IS NOT NULL)` |
| public.consent_records | idx_consent_records_stakeholder_id | btree | stakeholder_id | não | sim |  |
| public.consent_records | idx_consent_records_subject | btree | organization_id, finalidade, created_at | não | sim |  |
| public.cron_http_archive | cron_http_archive_created_idx | btree | response_created | não | sim |  |
| public.cron_http_archive | cron_http_archive_falhas_idx | btree | response_created | não | sim | `((status_code >= 500) OR timed_out)` |
| public.cron_http_archive | cron_http_archive_pkey | btree | response_id | sim | sim |  |
| public.cron_http_pedidos | cron_http_pedidos_pkey | btree | request_id | sim | sim |  |
| public.cron_job_esperado | cron_job_esperado_pkey | btree | jobname | sim | sim |  |
| public.dashboard_layouts | dashboard_layouts_pkey | btree | id | sim | sim |  |
| public.dashboard_layouts | dashboard_layouts_user_id_organization_id_dashboard_key_key | btree | user_id, organization_id, dashboard_key | sim | sim |  |
| public.dashboard_layouts | idx_dashboard_layouts_organization_id | btree | organization_id | não | sim |  |
| public.dashboard_layouts | idx_dashboard_layouts_user | btree | user_id, dashboard_key | não | sim |  |
| public.data_subject_requests | data_subject_requests_pkey | btree | id | sim | sim |  |
| public.data_subject_requests | idx_dsr_org_status | btree | organization_id, status, due_at | não | sim |  |
| public.data_subject_requests | idx_dsr_subject | btree | organization_id | não | sim |  |
| public.db_health_snapshots | db_health_snapshots_pkey | btree | id | sim | sim |  |
| public.db_health_snapshots | idx_db_health_captured_brin | brin | captured_at | não | sim |  |
| public.db_health_snapshots | idx_db_health_snapshots_captured_at | btree | captured_at | não | sim |  |
| public.deal_activities | deal_activities_pkey | btree | id | sim | sim |  |
| public.deal_activities | idx_deal_activities_deal | btree | deal_id, created_at | não | sim |  |
| public.deal_activities | idx_deal_activities_org | btree | organization_id | não | sim |  |
| public.deal_lost_reasons | deal_lost_reasons_label_org_uniq | btree | organization_id, label | sim | sim |  |
| public.deal_lost_reasons | deal_lost_reasons_pkey | btree | id | sim | sim |  |
| public.deal_lost_reasons | idx_deal_lost_reasons_org | btree | organization_id, position | não | sim |  |
| public.deal_predictions | deal_predictions_deal_id_key | btree | deal_id | sim | sim |  |
| public.deal_predictions | deal_predictions_pkey | btree | id | sim | sim |  |
| public.deal_predictions | idx_deal_predictions_close | btree | predicted_close_date | não | sim |  |
| public.deal_predictions | idx_deal_predictions_org | btree | organization_id, win_probability | não | sim |  |
| public.deal_stages | deal_stages_org_nome_uk | btree | organization_id | sim | sim |  |
| public.deal_stages | deal_stages_pkey | btree | id | sim | sim |  |
| public.deal_stages | idx_deal_stages_org | btree | organization_id | não | sim |  |
| public.deal_stages | idx_deal_stages_user_pos | btree | user_id, position | não | sim |  |
| public.deal_task_calendar_links | deal_task_calendar_links_pkey | btree | id | sim | sim |  |
| public.deal_task_calendar_links | deal_task_calendar_links_unico | btree | task_id, email_account_id | sim | sim |  |
| public.deal_task_calendar_links | idx_dtc_links_conta | btree | email_account_id | não | sim |  |
| public.deal_task_calendar_links | idx_dtc_links_org | btree | organization_id | não | sim |  |
| public.deal_task_calendar_links | ux_dtc_links_evento | btree | email_account_id, evento_id | sim | sim |  |
| public.deal_tasks | deal_tasks_pkey | btree | id | sim | sim |  |
| public.deal_tasks | idx_deal_tasks_assigned_to | btree | assigned_to | não | sim |  |
| public.deal_tasks | idx_deal_tasks_deal | btree | deal_id | não | sim |  |
| public.deal_tasks | idx_deal_tasks_org | btree | organization_id | não | sim |  |
| public.deal_tasks | idx_deal_tasks_org_due | btree | organization_id, due_at | não | sim | `((due_at IS NOT NULL) AND (completed = false))` |
| public.deal_tasks | idx_deal_tasks_responsavel | btree | organization_id, assigned_to, completed | não | sim |  |
| public.deal_tasks | idx_deal_tasks_user_due | btree | user_id, due_at | não | sim |  |
| public.deals | deals_org_hubspot_id_uk | btree | organization_id, hubspot_id | sim | sim | `(hubspot_id IS NOT NULL)` |
| public.deals | deals_pkey | btree | id | sim | sim |  |
| public.deals | idx_deals_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` |
| public.deals | idx_deals_company | btree | company_id | não | sim |  |
| public.deals | idx_deals_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` |
| public.deals | idx_deals_lost_reason | btree | lost_reason_id | não | sim | `(lost_reason_id IS NOT NULL)` |
| public.deals | idx_deals_org | btree | organization_id | não | sim |  |
| public.deals | idx_deals_stage | btree | stage_id | não | sim |  |
| public.deals | idx_deals_stakeholder | btree | stakeholder_id | não | sim |  |
| public.deals | idx_deals_user_stage | btree | user_id, stage_id, position | não | sim |  |
| public.dlq_alert_history | dlq_alert_history_pkey | btree | id | sim | sim |  |
| public.dlq_alert_history | idx_dlq_alert_history_org_kind_time | btree | organization_id, queue_kind, triggered_at | não | sim |  |
| public.dlq_alert_history | idx_dlq_alert_history_org_time | btree | organization_id, triggered_at | não | sim |  |
| public.dlq_alert_settings | dlq_alert_settings_pkey | btree | organization_id, queue_kind | sim | sim |  |
| public.dlq_health_snapshots | dlq_health_snapshots_pkey | btree | id | sim | sim |  |
| public.dlq_health_snapshots | idx_dlq_snapshots_org_kind_time | btree | organization_id, queue_kind, captured_at | não | sim |  |
| public.dlq_health_snapshots | idx_dlq_snapshots_org_time | btree | organization_id, captured_at | não | sim |  |
| public.email_accounts | email_accounts_pkey | btree | id | sim | sim |  |
| public.email_accounts | idx_email_accounts_active | btree | active | não | sim | `(active = true)` |
| public.email_accounts | idx_email_accounts_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` |
| public.email_accounts | idx_email_accounts_org | btree | organization_id | não | sim |  |
| public.email_accounts | idx_email_accounts_org_scope | btree | organization_id, scope_type | não | sim |  |
| public.email_accounts | idx_email_accounts_unique | btree | user_id, provider, email | sim | sim |  |
| public.email_suppressions | email_suppressions_organization_id_email_key | btree | organization_id, email | sim | sim |  |
| public.email_suppressions | email_suppressions_pkey | btree | id | sim | sim |  |
| public.email_suppressions | idx_email_suppressions_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` |
| public.email_suppressions | idx_email_suppressions_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` |
| public.email_suppressions | idx_email_suppressions_source_campaign | btree | source_campaign_id | não | sim |  |
| public.email_sync_log | email_sync_log_pkey | btree | id | sim | sim |  |
| public.email_sync_log | idx_email_sync_log_account_created | btree | email_account_id, created_at | não | sim |  |
| public.email_sync_log | idx_email_sync_log_created | btree | created_at | não | sim |  |
| public.email_sync_log | idx_email_sync_log_created_brin | brin | created_at | não | sim |  |
| public.email_sync_log | idx_email_sync_log_org_created | btree | organization_id, created_at | não | sim |  |
| public.email_templates | email_templates_organization_id_name_key | btree | organization_id, name | sim | sim |  |
| public.email_templates | email_templates_pkey | btree | id | sim | sim |  |
| public.email_templates | idx_email_templates_org | btree | organization_id, updated_at | não | sim | `(deleted_at IS NULL)` |
| public.enrichment_provider_pricing | enrichment_provider_pricing_pkey | btree | organization_id, provider, capability | sim | sim |  |
| public.enrichment_provider_runs | enrichment_provider_runs_pkey | btree | id | sim | sim |  |
| public.enrichment_provider_runs | idx_enrichment_provider_runs_attempt | btree | attempt_id, attempt_order | não | sim |  |
| public.enrichment_provider_runs | idx_enrichment_provider_runs_contact | btree | contact_id, created_at | não | sim | `(contact_id IS NOT NULL)` |
| public.enrichment_provider_runs | idx_enrichment_provider_runs_org_created | btree | organization_id, created_at | não | sim |  |
| public.feature_flags | feature_flags_flag_key_uk | btree | flag_key | sim | sim |  |
| public.feature_flags | feature_flags_pkey | btree | id | sim | sim |  |
| public.feature_flags | idx_feature_flags_organization_id | btree | organization_id | não | sim |  |
| public.health_checks | health_checks_pkey | btree | id | sim | sim |  |
| public.idempotency_keys | idempotency_keys_pkey | btree | id | sim | sim |  |
| public.idempotency_keys | idempotency_keys_user_id_key_key | btree | user_id, key | sim | sim |  |
| public.idempotency_keys | idx_idempotency_keys_created_at | btree | created_at | não | sim |  |
| public.incidents | idx_incidents_open | btree | started_at | não | sim | `((resolved_at IS NULL) AND (deleted_at IS NULL))` |
| public.incidents | idx_incidents_org | btree | organization_id, started_at | não | sim | `(deleted_at IS NULL)` |
| public.incidents | idx_incidents_public | btree | started_at | não | sim | `(is_public AND (deleted_at IS NULL))` |
| public.incidents | incidents_pkey | btree | id | sim | sim |  |
| public.indicadores_360_chaves | indicadores_360_chaves_chave_hash_key | btree | chave_hash | sim | sim |  |
| public.indicadores_360_chaves | indicadores_360_chaves_pkey | btree | id | sim | sim |  |
| public.instagram_scrape_dead_letter | idx_ig_dlq_org_time | btree | organization_id, last_seen_at | não | sim |  |
| public.instagram_scrape_dead_letter | instagram_scrape_dead_letter_pkey | btree | id | sim | sim |  |
| public.instagram_scrape_queue | idx_ig_queue_config_hash_active | btree | organization_id, config_hash | sim | sim | `(status = ANY (ARRAY['queued'::text, 'running'::text]))` |
| public.instagram_scrape_queue | idx_ig_queue_due | btree | status, next_run_at, priority | não | sim | `(status = ANY (ARRAY['queued'::text, 'running'::text]))` |
| public.instagram_scrape_queue | idx_ig_queue_org | btree | organization_id, created_at | não | sim |  |
| public.instagram_scrape_queue | idx_ig_queue_sla | btree | sla_seconds | não | sim | `(sla_seconds IS NOT NULL)` |
| public.instagram_scrape_queue | idx_ig_queue_sla_due | btree | status, next_run_at, created_at, sla_seconds | não | sim |  |
| public.instagram_scrape_queue | idx_instagram_scrape_queue_created_by | btree | created_by | não | sim |  |
| public.instagram_scrape_queue | instagram_scrape_queue_pkey | btree | id | sim | sim |  |
| public.instagram_scrape_results | idx_ig_results_org_time | btree | organization_id, fetched_at | não | sim |  |
| public.instagram_scrape_results | idx_ig_results_queue | btree | queue_id | não | sim |  |
| public.instagram_scrape_results | instagram_scrape_results_pkey | btree | id | sim | sim |  |
| public.intent_signals | idx_intent_signals_company_id | btree | company_id | não | sim |  |
| public.intent_signals | idx_intent_signals_org | btree | organization_id | não | sim |  |
| public.intent_signals | idx_intent_signals_strength | btree | strength | não | sim |  |
| public.intent_signals | idx_intent_signals_user_created | btree | user_id, created_at | não | sim |  |
| public.intent_signals | idx_intent_signals_user_id | btree | user_id | não | sim |  |
| public.intent_signals | intent_signals_pkey | btree | id | sim | sim |  |
| public.ip_allowlist | ip_allowlist_org_cidr_key | btree | organization_id, cidr | sim | sim |  |
| public.ip_allowlist | ip_allowlist_org_idx | btree | organization_id | não | sim |  |
| public.ip_allowlist | ip_allowlist_pkey | btree | id | sim | sim |  |
| public.ipc_config | idx_ipc_config_org | btree | organization_id | não | sim |  |
| public.ipc_config | idx_ipc_config_user_id | btree | user_id | não | sim |  |
| public.ipc_config | ipc_config_pkey | btree | id | sim | sim |  |
| public.ipc_config | ipc_config_um_ativo_por_org | btree | organization_id | sim | sim | `is_active` |
| public.job_exports | idx_job_exports_arquivado | btree | created_at | não | sim | `(arquivado_em IS NOT NULL)` |
| public.job_exports | idx_job_exports_expiravel | btree | created_at | não | sim | `(file_url IS NOT NULL)` |
| public.job_exports | idx_job_exports_job | btree | job_id | não | sim |  |
| public.job_exports | idx_job_exports_org | btree | organization_id | não | sim |  |
| public.job_exports | idx_job_exports_user | btree | user_id | não | sim |  |
| public.job_exports | job_exports_pkey | btree | id | sim | sim |  |
| public.lead_score_models | lead_score_models_pkey | btree | id | sim | sim |  |
| public.lead_score_models | lead_score_models_um_ativo | btree | organization_id | sim | sim | `ativo` |
| public.lead_score_models | lead_score_models_versao_unica | btree | organization_id, versao | sim | sim |  |
| public.lead_scores | idx_lead_scores_org_tier | btree | organization_id, tier, score | não | sim |  |
| public.lead_scores | idx_lead_scores_score | btree | organization_id, score | não | sim |  |
| public.lead_scores | lead_scores_pkey | btree | id | sim | sim |  |
| public.lead_scores | lead_scores_stakeholder_id_key | btree | stakeholder_id | sim | sim |  |
| public.login_attempts | idx_login_attempts_created_at | btree | created_at | não | sim |  |
| public.login_attempts | idx_login_attempts_pendentes | btree | email, created_at | não | sim | `(resultado = 'pendente'::text)` |
| public.login_attempts | idx_login_attempts_user_id | btree | user_id, created_at | não | sim |  |
| public.login_attempts | login_attempts_pkey | btree | id | sim | sim |  |
| public.login_attempts | login_attempts_session_id_key | btree | session_id | sim | sim |  |
| public.lusha_contacts | idx_lc_bitrix_card | btree | bitrix_card_id | não | sim | `(bitrix_card_id IS NOT NULL)` |
| public.lusha_contacts | idx_lc_company_org | btree | organization_id, company_id, enrichment_status | não | sim |  |
| public.lusha_contacts | idx_lc_dept_org | btree | organization_id, department_en, enrichment_status | não | sim |  |
| public.lusha_contacts | idx_lc_email | btree | organization_id, email | não | sim | `(email IS NOT NULL)` |
| public.lusha_contacts | idx_lc_linkedin_followers | btree | linkedin_followers_count | não | sim | `(linkedin_followers_count IS NOT NULL)` |
| public.lusha_contacts | idx_lc_linkedin_url_org | btree | organization_id, linkedin_url | não | sim | `(linkedin_url IS NOT NULL)` |
| public.lusha_contacts | idx_lc_pushing_bitrix | btree | updated_at | não | sim | `(enrichment_status = 'pushing_bitrix'::text)` |
| public.lusha_contacts | idx_lc_raw_payload_gin | gin | raw_lusha_payload | não | sim | `(raw_lusha_payload IS NOT NULL)` |
| public.lusha_contacts | idx_lc_session | btree | session_id | não | sim | `(session_id IS NOT NULL)` |
| public.lusha_contacts | idx_lc_skills | gin | linkedin_skills | não | sim | `(linkedin_skills IS NOT NULL)` |
| public.lusha_contacts | idx_lc_status_created | btree | enrichment_status, created_at | não | sim |  |
| public.lusha_contacts | idx_lc_unique_linkedin_org | btree | organization_id, linkedin_url | sim | sim | `((linkedin_url IS NOT NULL) AND (is_duplicate = false))` |
| public.lusha_contacts | idx_lc_user | btree | user_id, created_at | não | sim |  |
| public.lusha_contacts | idx_lusha_contacts_bitrix_contact_id | btree | bitrix_contact_id | não | sim | `((bitrix_contact_id IS NOT NULL) AND (bitrix_contact_id <> ''::text))` |
| public.lusha_contacts | idx_lusha_contacts_company_id | btree | company_id | não | sim |  |
| public.lusha_contacts | idx_lusha_contacts_crm_card | btree | crm_card_id | não | sim | `(crm_card_id IS NOT NULL)` |
| public.lusha_contacts | idx_lusha_contacts_crm_contact | btree | crm_contact_id | não | sim | `(crm_contact_id IS NOT NULL)` |
| public.lusha_contacts | idx_lusha_contacts_dedup_hash | btree | dedup_hash | não | sim | `((dedup_hash IS NOT NULL) AND (dedup_hash <> ''::text))` |
| public.lusha_contacts | idx_lusha_contacts_email_recusado | btree | organization_id | não | sim | `(email_validation_status = ANY (ARRAY['invalido'::text, 'inexistente'::text]))` |
| public.lusha_contacts | idx_lusha_contacts_linkedin_cache | btree | last_enriched_at | não | sim | `((linkedin_url IS NOT NULL) AND (btrim(linkedin_url) <> ''::text) AND (last_enriched_at IS NOT NULL))` |
| public.lusha_contacts | idx_lusha_contacts_org_pending | btree | organization_id | não | sim | `(enrichment_status = 'pending_enrichment'::text)` |
| public.lusha_contacts | idx_lusha_contacts_org_status | btree | organization_id, enrichment_status | não | sim | `(enrichment_status IS NOT NULL)` |
| public.lusha_contacts | idx_lusha_contacts_org_status_queue | btree | organization_id, enrichment_status, created_at | não | sim |  |
| public.lusha_contacts | idx_lusha_contacts_push_queue | btree | organization_id, enrichment_status | não | sim | `(enrichment_status = ANY (ARRAY['enriched'::text, 'pushing_bitrix'::text, 'error_bitrix'::text]))` |
| public.lusha_contacts | idx_lusha_contacts_session_id | btree | session_id, created_at | não | sim | `(session_id IS NOT NULL)` |
| public.lusha_contacts | idx_lusha_contacts_source_apollo | btree | organization_id, created_at | não | sim | `(contact_source = 'apollo'::text)` |
| public.lusha_contacts | idx_lusha_contacts_stakeholder_id | btree | stakeholder_id | não | sim |  |
| public.lusha_contacts | idx_lusha_contacts_unique_per_org | btree | organization_id | sim | sim | `((linkedin_url IS NOT NULL) AND (btrim(linkedin_url) <> ''::text))` |
| public.lusha_contacts | idx_lusha_contacts_user | btree | user_id | não | sim |  |
| public.lusha_contacts | lusha_contacts_company_linkedin_url_idx | btree | company_linkedin_url | não | sim | `(company_linkedin_url IS NOT NULL)` |
| public.lusha_contacts | lusha_contacts_dedup_hash_idx | btree | dedup_hash | não | sim | `(dedup_hash IS NOT NULL)` |
| public.lusha_contacts | lusha_contacts_org_linkedin_uk | btree | organization_id, linkedin_public_id | sim | sim |  |
| public.lusha_contacts | lusha_contacts_org_name_title_no_li_uk | btree | organization_id | sim | sim | `(linkedin_public_id IS NULL)` |
| public.lusha_contacts | lusha_contacts_pkey | btree | id | sim | sim |  |
| public.lusha_contacts | lusha_contacts_status_org_idx | btree | organization_id, enrichment_status | não | sim |  |
| public.lusha_credit_usage_log | idx_lcul_operation | btree | operation, created_at | não | sim |  |
| public.lusha_credit_usage_log | idx_lcul_org_created | btree | organization_id, created_at | não | sim |  |
| public.lusha_credit_usage_log | lusha_credit_usage_log_pkey | btree | id | sim | sim |  |
| public.lusha_dm_search_history | idx_lusha_dm_hist_org_created | btree | organization_id, created_at | não | sim |  |
| public.lusha_dm_search_history | idx_lusha_dm_hist_user_created | btree | user_id, created_at | não | sim |  |
| public.lusha_dm_search_history | idx_lusha_dm_hist_user_domain | btree | user_id, domain | não | sim |  |
| public.lusha_dm_search_history | idx_lusha_dm_hist_user_status | btree | user_id, status | não | sim |  |
| public.lusha_dm_search_history | lusha_dm_search_history_pkey | btree | id | sim | sim |  |
| public.lusha_search_sessions | idx_lss_bitrix | btree | bitrix_card_id | não | sim | `(bitrix_card_id IS NOT NULL)` |
| public.lusha_search_sessions | idx_lss_company | btree | company_id | não | sim |  |
| public.lusha_search_sessions | idx_lss_created | btree | created_at | não | sim |  |
| public.lusha_search_sessions | idx_lss_org | btree | organization_id | não | sim |  |
| public.lusha_search_sessions | idx_lss_status | btree | status | não | sim |  |
| public.lusha_search_sessions | idx_lusha_search_sessions_org_idem | btree | organization_id, idempotency_key | não | sim | `(idempotency_key IS NOT NULL)` |
| public.lusha_search_sessions | idx_lusha_sessions_user | btree | user_id | não | sim |  |
| public.lusha_search_sessions | lusha_search_sessions_idem_uk | btree | idempotency_key | sim | sim | `(idempotency_key IS NOT NULL)` |
| public.lusha_search_sessions | lusha_search_sessions_pkey | btree | id | sim | sim |  |
| public.message_channels | idx_message_channels_created_by | btree | created_by | não | sim |  |
| public.message_channels | idx_message_channels_org | btree | organization_id, channel | não | sim | `(deleted_at IS NULL)` |
| public.message_channels | message_channels_nome_unico | btree | organization_id, name | sim | sim |  |
| public.message_channels | message_channels_pkey | btree | id | sim | sim |  |
| public.message_logs | idx_message_logs_channel_id | btree | channel_id | não | sim |  |
| public.message_logs | idx_message_logs_org_created | btree | organization_id, created_at | não | sim |  |
| public.message_logs | idx_message_logs_status | btree | organization_id, status | não | sim | `(status = ANY (ARRAY['queued'::text, 'sending'::text, 'failed'::text]))` |
| public.message_logs | idx_message_logs_user_id | btree | user_id | não | sim |  |
| public.message_logs | message_logs_pkey | btree | id | sim | sim |  |
| public.message_logs | uq_message_logs_dedupe | btree | organization_id, dedupe_key | sim | sim | `(dedupe_key IS NOT NULL)` |
| public.mirror_carriers | idx_mirror_carriers_cnpj | btree | cnpj | não | sim | `(cnpj IS NOT NULL)` |
| public.mirror_carriers | mirror_carriers_origin_key_external_id_key | btree | origin_key, external_id | sim | sim |  |
| public.mirror_carriers | mirror_carriers_pkey | btree | id | sim | sim |  |
| public.mirror_contacts | idx_mirror_contacts_company | btree | origin_key, company_id | não | sim |  |
| public.mirror_contacts | mirror_contacts_origin_key_external_id_key | btree | origin_key, external_id | sim | sim |  |
| public.mirror_contacts | mirror_contacts_pkey | btree | id | sim | sim |  |
| public.mirror_employees | idx_mirror_employees_status | btree | status | não | sim |  |
| public.mirror_employees | mirror_employees_origin_key_external_id_key | btree | origin_key, external_id | sim | sim |  |
| public.mirror_employees | mirror_employees_pkey | btree | id | sim | sim |  |
| public.mirror_origins | mirror_origins_pkey | btree | key | sim | sim |  |
| public.mirror_suppliers | idx_mirror_suppliers_cnpj | btree | cnpj | não | sim | `(cnpj IS NOT NULL)` |
| public.mirror_suppliers | idx_mirror_suppliers_nome | btree |  | não | sim |  |
| public.mirror_suppliers | mirror_suppliers_origin_key_external_id_key | btree | origin_key, external_id | sim | sim |  |
| public.mirror_suppliers | mirror_suppliers_pkey | btree | id | sim | sim |  |
| public.next_best_actions | idx_next_best_actions_org_priority | btree | organization_id, priority, suggested_at | não | sim |  |
| public.next_best_actions | idx_next_best_actions_pending | btree | organization_id | não | sim | `(dismissed_at IS NULL)` |
| public.next_best_actions | idx_next_best_actions_stakeholder_id | btree | stakeholder_id | não | sim |  |
| public.next_best_actions | next_best_actions_deal_unique | btree | deal_id | sim | sim |  |
| public.next_best_actions | next_best_actions_pkey | btree | id | sim | sim |  |
| public.notifications | idx_notifications_created_at | btree | created_at | não | sim |  |
| public.notifications | idx_notifications_org | btree | organization_id | não | sim |  |
| public.notifications | idx_notifications_unread | btree | user_id, created_at | não | sim | `(read = false)` |
| public.notifications | idx_notifications_user_created | btree | user_id, created_at | não | sim |  |
| public.notifications | notifications_pkey | btree | id | sim | sim |  |
| public.oauth_sandbox_snapshots | idx_oauth_snapshots_org_created | btree | organization_id, created_at | não | sim |  |
| public.oauth_sandbox_snapshots | idx_oauth_snapshots_provider | btree | organization_id, provider, created_at | não | sim |  |
| public.oauth_sandbox_snapshots | oauth_sandbox_snapshots_pkey | btree | id | sim | sim |  |
| public.oauth_state_nonces | idx_oauth_state_nonces_organization_id | btree | organization_id | não | sim |  |
| public.oauth_state_nonces | idx_oauth_state_nonces_user_expires | btree | user_id, expires_at | não | sim |  |
| public.oauth_state_nonces | oauth_state_nonces_pkey | btree | nonce | sim | sim |  |
| public.oracle_rate_limits | idx_oracle_rate_limits_window | btree | organization_id, window_start | não | sim |  |
| public.oracle_rate_limits | oracle_rate_limits_organization_id_action_window_start_key | btree | organization_id, action, window_start | sim | sim |  |
| public.oracle_rate_limits | oracle_rate_limits_pkey | btree | id | sim | sim |  |
| public.org_credit_budgets | org_credit_budgets_org_provider_key | btree | organization_id, provider | sim | sim |  |
| public.org_credit_budgets | org_credit_budgets_pkey | btree | id | sim | sim |  |
| public.org_function_rate_limits | org_function_rate_limits_pkey | btree | id | sim | sim |  |
| public.org_function_rate_limits | org_function_rate_limits_window_key | btree | function_name, scope_kind, scope_id, window_start | sim | sim |  |
| public.org_integrations | org_integrations_organization_id_provider_key | btree | organization_id, provider | sim | sim |  |
| public.org_integrations | org_integrations_pkey | btree | id | sim | sim |  |
| public.org_proxies | org_proxies_active_idx | btree | organization_id, is_active | não | sim |  |
| public.org_proxies | org_proxies_pkey | btree | id | sim | sim |  |
| public.org_retry_policies | idx_org_retry_policies_source_advisory_id | btree | source_advisory_id | não | sim |  |
| public.org_retry_policies | idx_org_retry_policies_updated_by | btree | updated_by | não | sim |  |
| public.org_retry_policies | org_retry_policies_pkey | btree | organization_id | sim | sim |  |
| public.org_scrape_rate_limits | org_scrape_rate_limits_pkey | btree | organization_id | sim | sim |  |
| public.org_violation_alert_settings | org_violation_alert_settings_pkey | btree | organization_id | sim | sim |  |
| public.org_violation_alerts | idx_org_violation_alerts_org_time | btree | organization_id, triggered_at | não | sim |  |
| public.org_violation_alerts | org_violation_alerts_pkey | btree | id | sim | sim |  |
| public.organization_invites | idx_invites_org | btree | organization_id | não | sim |  |
| public.organization_invites | organization_invites_email_idx | btree |  | não | sim | `(email IS NOT NULL)` |
| public.organization_invites | organization_invites_pkey | btree | id | sim | sim |  |
| public.organization_invites | organization_invites_token_key | btree | token | sim | sim |  |
| public.organization_members | idx_org_members_active | btree | organization_id, user_id | não | sim | `(deleted_at IS NULL)` |
| public.organization_members | idx_org_members_org | btree | organization_id | não | sim |  |
| public.organization_members | idx_org_members_scim_id | btree | organization_id, scim_external_id | sim | sim | `(scim_external_id IS NOT NULL)` |
| public.organization_members | idx_org_members_user | btree | user_id | não | sim |  |
| public.organization_members | organization_members_organization_id_user_id_key | btree | organization_id, user_id | sim | sim |  |
| public.organization_members | organization_members_pkey | btree | id | sim | sim |  |
| public.organizations | idx_organizations_plan_id | btree | plan_id | não | sim |  |
| public.organizations | organizations_pkey | btree | id | sim | sim |  |
| public.organizations | organizations_slug_key | btree | slug | sim | sim |  |
| public.organizations_deleted_audit | organizations_deleted_audit_org_idx | btree | organization_id | não | sim |  |
| public.organizations_deleted_audit | organizations_deleted_audit_pkey | btree | id | sim | sim |  |
| public.partition_advisories | idx_partition_advisories_policy_id | btree | policy_id | não | sim |  |
| public.partition_advisories | idx_partition_advisories_table_created | btree | table_name, created_at | não | sim |  |
| public.partition_advisories | idx_partition_advisories_unacked | btree | table_name | não | sim | `(acknowledged_at IS NULL)` |
| public.partition_advisories | partition_advisories_pkey | btree | id | sim | sim |  |
| public.partition_policies | partition_policies_pkey | btree | id | sim | sim |  |
| public.partition_policies | partition_policies_table_name_key | btree | table_name | sim | sim |  |
| public.pg_net_health_snapshots | idx_pg_net_health_snapshots_captured_at | btree | captured_at | não | sim |  |
| public.pg_net_health_snapshots | idx_pgnet_health_captured_brin | brin | captured_at | não | sim |  |
| public.pg_net_health_snapshots | pg_net_health_snapshots_pkey | btree | id | sim | sim |  |
| public.pii_redaction_rules | idx_pii_rules_org | btree | organization_id, enabled | não | sim |  |
| public.pii_redaction_rules | pii_redaction_rules_pkey | btree | id | sim | sim |  |
| public.pii_redaction_rules | pii_redaction_rules_unique | btree | organization_id, category | sim | sim |  |
| public.places_api_usage | places_api_usage_organization_id_month_key | btree | organization_id, month | sim | sim |  |
| public.places_api_usage | places_api_usage_pkey | btree | id | sim | sim |  |
| public.plans | plans_pkey | btree | id | sim | sim |  |
| public.plans | plans_slug_key | btree | slug | sim | sim |  |
| public.profiles | profiles_pkey | btree | id | sim | sim |  |
| public.public_api_event_stream | idx_public_api_event_stream_org_seq | btree | organization_id, seq | não | sim |  |
| public.public_api_event_stream | public_api_event_stream_audit_id_key | btree | audit_id | sim | sim |  |
| public.public_api_event_stream | public_api_event_stream_pkey | btree | seq | sim | sim |  |
| public.push_subscriptions | idx_push_subscriptions_org | btree | organization_id | não | sim |  |
| public.push_subscriptions | idx_push_subscriptions_user | btree | user_id | não | sim |  |
| public.push_subscriptions | push_subscriptions_endpoint_key | btree | endpoint | sim | sim |  |
| public.push_subscriptions | push_subscriptions_pkey | btree | id | sim | sim |  |
| public.qa_ingest_tokens | idx_qa_ingest_tokens_created_by | btree | created_by | não | sim |  |
| public.qa_ingest_tokens | qa_ingest_tokens_active_idx | btree | created_at | não | sim | `(revoked_at IS NULL)` |
| public.qa_ingest_tokens | qa_ingest_tokens_pkey | btree | id | sim | sim |  |
| public.qa_ingest_tokens | qa_ingest_tokens_token_hash_key | btree | token_hash | sim | sim |  |
| public.qa_reaper_runs | idx_qa_reaper_runs_ran_at | btree | ran_at | não | sim |  |
| public.qa_reaper_runs | qa_reaper_runs_pkey | btree | id | sim | sim |  |
| public.qa_test_runs | idx_qa_test_runs_created_at | btree | created_at | não | sim |  |
| public.qa_test_runs | idx_qa_test_runs_kind_created | btree | kind, created_at | não | sim |  |
| public.qa_test_runs | idx_qa_test_runs_round | btree | round | não | sim |  |
| public.qa_test_runs | qa_test_runs_pkey | btree | id | sim | sim |  |
| public.qa_test_runs | qa_test_runs_run_key_key | btree | run_key | sim | sim |  |
| public.queue_sla_defaults | queue_sla_defaults_pkey | btree | queue_kind | sim | sim |  |
| public.queue_sla_history | idx_queue_sla_history_kind_created | btree | queue_kind, created_at | não | sim |  |
| public.queue_sla_history | queue_sla_history_pkey | btree | id | sim | sim |  |
| public.reaper_alert_history | idx_reaper_alert_history_triggered_at | btree | triggered_at | não | sim |  |
| public.reaper_alert_history | reaper_alert_history_pkey | btree | id | sim | sim |  |
| public.reaper_alert_settings | reaper_alert_settings_pkey | btree | id | sim | sim |  |
| public.reaper_alert_settings | reaper_alert_settings_singleton_key | btree | singleton | sim | sim |  |
| public.retry_policy_advisories | idx_retry_advisories_org | btree | organization_id, created_at | não | sim |  |
| public.retry_policy_advisories | idx_retry_policy_advisories_applied_by | btree | applied_by | não | sim |  |
| public.retry_policy_advisories | idx_retry_policy_advisories_pending | btree | created_at | não | sim | `((applied_at IS NULL) AND (dismissed_at IS NULL))` |
| public.retry_policy_advisories | idx_retry_policy_advisories_rolled_back_by | btree | rolled_back_by | não | sim |  |
| public.retry_policy_advisories | retry_policy_advisories_pkey | btree | id | sim | sim |  |
| public.robots_cache | idx_robots_cache_expires | btree | expires_at | não | sim |  |
| public.robots_cache | robots_cache_pkey | btree | host | sim | sim |  |
| public.role_permissions | idx_role_permissions_org | btree | organization_id | não | sim |  |
| public.role_permissions | role_permissions_organization_id_role_resource_key | btree | organization_id, role, resource | sim | sim |  |
| public.role_permissions | role_permissions_pkey | btree | id | sim | sim |  |
| public.sales_goals | idx_sales_goals_org_period | btree | organization_id, period_start | não | sim |  |
| public.sales_goals | idx_sales_goals_owner | btree | organization_id, owner_id, period_start | não | sim |  |
| public.sales_goals | sales_goals_pkey | btree | id | sim | sim |  |
| public.sales_goals | sales_goals_unique_scope | btree | organization_id, owner_id, period, period_start, metric | sim | sim |  |
| public.satisfaction_responses | idx_satisfaction_responses_company_id | btree | company_id | não | sim |  |
| public.satisfaction_responses | idx_satisfaction_responses_org | btree | organization_id, responded_at | não | sim |  |
| public.satisfaction_responses | idx_satisfaction_responses_survey | btree | survey_id, responded_at | não | sim |  |
| public.satisfaction_responses | satisfaction_responses_pkey | btree | id | sim | sim |  |
| public.satisfaction_responses | satisfaction_responses_token_key | btree | token | sim | sim |  |
| public.satisfaction_surveys | idx_satisfaction_surveys_org | btree | organization_id, created_at | não | sim |  |
| public.satisfaction_surveys | satisfaction_surveys_pkey | btree | id | sim | sim |  |
| public.scheduled_report_runs | idx_sched_report_runs_report | btree | report_id, created_at | não | sim |  |
| public.scheduled_report_runs | scheduled_report_runs_pkey | btree | id | sim | sim |  |
| public.scheduled_report_runs | uq_sched_report_runs_period | btree | report_id, period_start | sim | sim | `(status = ANY (ARRAY['pending'::text, 'sent'::text]))` |
| public.scheduled_reports | idx_scheduled_reports_due | btree | hour_utc | não | sim | `((deleted_at IS NULL) AND active)` |
| public.scheduled_reports | idx_scheduled_reports_organization_id | btree | organization_id | não | sim |  |
| public.scheduled_reports | idx_scheduled_reports_user | btree | user_id | não | sim | `(deleted_at IS NULL)` |
| public.scheduled_reports | scheduled_reports_pkey | btree | id | sim | sim |  |
| public.scrape_dead_letter | idx_scrape_dlq_org | btree | organization_id, failed_at | não | sim |  |
| public.scrape_dead_letter | scrape_dead_letter_pkey | btree | id | sim | sim |  |
| public.scrape_jobs | idx_scrape_jobs_created_at | btree | created_at | não | sim |  |
| public.scrape_jobs | idx_scrape_jobs_external_id | btree | external_id | não | sim |  |
| public.scrape_jobs | idx_scrape_jobs_org | btree | organization_id | não | sim |  |
| public.scrape_jobs | idx_scrape_jobs_org_status | btree | organization_id, status | não | sim |  |
| public.scrape_jobs | idx_scrape_jobs_pending_active | btree | created_at, id | não | sim | `(status = ANY (ARRAY['pending'::scrape_job_status, 'running'::scrape_job_status, 'working'::scrape_job_status]))` |
| public.scrape_jobs | idx_scrape_jobs_source | btree | source | não | sim |  |
| public.scrape_jobs | idx_scrape_jobs_status | btree | status | não | sim |  |
| public.scrape_jobs | idx_scrape_jobs_user_created | btree | user_id, created_at | não | sim |  |
| public.scrape_jobs | idx_scrape_jobs_user_id | btree | user_id | não | sim |  |
| public.scrape_jobs | scrape_jobs_org_config_active_uk | btree | organization_id, config_hash | sim | sim | `((status = ANY (ARRAY['pending'::scrape_job_status, 'running'::scrape_job_status, 'working'::scrape_job_status])) AND (config_hash IS NOT NULL))` |
| public.scrape_jobs | scrape_jobs_pkey | btree | id | sim | sim |  |
| public.scrape_jobs | scrape_jobs_trace_id_idx | btree | trace_id | não | sim | `(trace_id IS NOT NULL)` |
| public.scrape_queue | idx_scrape_queue_claim | btree | scrape_job_id, id, payload, created_at | não | sim | `(status = 'queued'::scrape_queue_status)` |
| public.scrape_queue | idx_scrape_queue_due | btree | status, next_run_at, priority | não | sim | `(status = 'queued'::scrape_queue_status)` |
| public.scrape_queue | idx_scrape_queue_org | btree | organization_id | não | sim |  |
| public.scrape_queue | idx_scrape_queue_org_status | btree | organization_id, status, next_run_at | não | sim |  |
| public.scrape_queue | idx_scrape_queue_scrape_job_id | btree | scrape_job_id | não | sim |  |
| public.scrape_queue | idx_scrape_queue_sla_due | btree | status, next_run_at, created_at, sla_seconds | não | sim |  |
| public.scrape_queue | idx_sq_queue_sla | btree | sla_seconds | não | sim | `(sla_seconds IS NOT NULL)` |
| public.scrape_queue | scrape_queue_pkey | btree | id | sim | sim |  |
| public.scrape_queue | uq_scrape_queue_idempotent | btree | organization_id, payload_hash | sim | sim | `(status = ANY (ARRAY['queued'::scrape_queue_status, 'processing'::scrape_queue_status]))` |
| public.scrape_results | idx_scrape_results_company_id | btree | company_id | não | sim |  |
| public.scrape_results | idx_scrape_results_job | btree | job_id | não | sim |  |
| public.scrape_results | idx_scrape_results_org | btree | organization_id | não | sim |  |
| public.scrape_results | idx_scrape_results_org_created | btree | organization_id, created_at | não | sim |  |
| public.scrape_results | idx_scrape_results_processed | btree | processed | não | sim |  |
| public.scrape_results | idx_scrape_results_user_id | btree | user_id | não | sim |  |
| public.scrape_results | scrape_results_pkey | btree | id | sim | sim |  |
| public.scrape_worker_state | scrape_worker_state_pkey | btree | worker_name | sim | sim |  |
| public.sla_alert_history | idx_sla_alert_history_kind_time | btree | queue_kind, triggered_at | não | sim |  |
| public.sla_alert_history | sla_alert_history_pkey | btree | id | sim | sim |  |
| public.sla_alert_settings | sla_alert_settings_pkey | btree | id | sim | sim |  |
| public.sla_autotune_runs | idx_sla_autotune_runs_kind_created | btree | queue_kind, created_at | não | sim |  |
| public.sla_autotune_runs | sla_autotune_runs_pkey | btree | id | sim | sim |  |
| public.sla_snapshots | sla_snapshots_captured_idx | btree | captured_at | não | sim |  |
| public.sla_snapshots | sla_snapshots_pkey | btree | id | sim | sim |  |
| public.sla_snapshots | sla_snapshots_queue_captured_idx | btree | queue_kind, captured_at | não | sim |  |
| public.stakeholders | idx_stakeholders_company | btree | company_id | não | sim |  |
| public.stakeholders | idx_stakeholders_company_vivos | btree | company_id | não | sim | `(deleted_at IS NULL)` |
| public.stakeholders | idx_stakeholders_department | btree | department | não | sim |  |
| public.stakeholders | idx_stakeholders_org | btree | organization_id | não | sim |  |
| public.stakeholders | idx_stakeholders_role | btree | role | não | sim |  |
| public.stakeholders | idx_stakeholders_seniority | btree | seniority | não | sim |  |
| public.stakeholders | idx_stakeholders_user_created | btree | user_id, created_at | não | sim |  |
| public.stakeholders | idx_stakeholders_user_id | btree | user_id | não | sim |  |
| public.stakeholders | stakeholders_org_hubspot_id_uk | btree | organization_id, hubspot_id | sim | sim | `(hubspot_id IS NOT NULL)` |
| public.stakeholders | stakeholders_pkey | btree | id | sim | sim |  |
| public.team_members | idx_team_members_team | btree | team_id | não | sim |  |
| public.team_members | idx_team_members_user | btree | organization_id, user_id | não | sim |  |
| public.team_members | team_members_pkey | btree | team_id, user_id | sim | sim |  |
| public.teams | idx_teams_org | btree | organization_id | não | sim | `(deleted_at IS NULL)` |
| public.teams | teams_org_nome_unico | btree | organization_id | sim | sim | `(deleted_at IS NULL)` |
| public.teams | teams_pkey | btree | id | sim | sim |  |
| public.user_roles | user_roles_pkey | btree | id | sim | sim |  |
| public.user_roles | user_roles_user_id_role_key | btree | user_id, role | sim | sim |  |
| public.vault_cookie_alert_history | idx_vault_alerts_servico_time | btree | servico, triggered_at | não | sim |  |
| public.vault_cookie_alert_history | vault_cookie_alert_history_pkey | btree | id | sim | sim |  |
| public.vault_cookie_snapshots | idx_vault_snapshots_servico_time | btree | servico, checked_at | não | sim |  |
| public.vault_cookie_snapshots | vault_cookie_snapshots_pkey | btree | id | sim | sim |  |
| public.warmup_profiles | warmup_profiles_organization_id_key | btree | organization_id | sim | sim |  |
| public.warmup_profiles | warmup_profiles_pkey | btree | id | sim | sim |  |
| public.web_scrape_dead_letter | idx_web_scrape_dl_org | btree | organization_id, failed_at | não | sim |  |
| public.web_scrape_dead_letter | idx_web_scrape_dl_pending | btree | failed_at | não | sim | `(replayed_at IS NULL)` |
| public.web_scrape_dead_letter | web_scrape_dead_letter_pkey | btree | id | sim | sim |  |
| public.web_scrape_queue | idx_web_scrape_queue_due | btree | status, next_run_at | não | sim | `(status = 'queued'::web_scrape_status)` |
| public.web_scrape_queue | idx_web_scrape_queue_org | btree | organization_id, created_at | não | sim |  |
| public.web_scrape_queue | idx_web_scrape_queue_sla_due | btree | status, next_run_at, created_at, sla_seconds | não | sim |  |
| public.web_scrape_queue | idx_web_scrape_queue_trace | btree | trace_id | não | sim |  |
| public.web_scrape_queue | idx_ws_queue_sla | btree | sla_seconds | não | sim | `(sla_seconds IS NOT NULL)` |
| public.web_scrape_queue | uq_web_scrape_queue_idempotent | btree | organization_id, config_hash | sim | sim | `(status = ANY (ARRAY['queued'::web_scrape_status, 'processing'::web_scrape_status]))` |
| public.web_scrape_queue | web_scrape_queue_pkey | btree | id | sim | sim |  |
| public.web_scrape_results | idx_web_scrape_results_org | btree | organization_id, fetched_at | não | sim |  |
| public.web_scrape_results | idx_web_scrape_results_task | btree | queue_task_id | não | sim |  |
| public.web_scrape_results | idx_web_scrape_results_trace | btree | trace_id | não | sim |  |
| public.web_scrape_results | web_scrape_results_pkey | btree | id | sim | sim |  |
| public.webhook_deliveries | idx_webhook_deliveries_org | btree | organization_id | não | sim |  |
| public.webhook_deliveries | idx_wh_deliv_pending | btree | next_retry_at | não | sim | `(status = 'pending'::text)` |
| public.webhook_deliveries | idx_wh_deliv_retry | btree | next_retry_at | não | sim | `(status = 'retrying'::text)` |
| public.webhook_deliveries | idx_wh_deliv_sending_stuck | btree | created_at | não | sim | `(status = 'sending'::text)` |
| public.webhook_deliveries | idx_wh_deliv_user | btree | user_id, created_at | não | sim |  |
| public.webhook_deliveries | idx_wh_deliv_webhook | btree | webhook_id, created_at | não | sim |  |
| public.webhook_deliveries | webhook_deliveries_pkey | btree | id | sim | sim |  |
| public.webhooks | idx_webhooks_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` |
| public.webhooks | idx_webhooks_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` |
| public.webhooks | idx_webhooks_org | btree | organization_id | não | sim |  |
| public.webhooks | idx_webhooks_user | btree | user_id | não | sim |  |
| public.webhooks | webhooks_pkey | btree | id | sim | sim |  |
| public.workflow_run_events | idx_workflow_run_events_org | btree | organization_id, created_at | não | sim |  |
| public.workflow_run_events | idx_workflow_run_events_run | btree | run_id, created_at | não | sim |  |
| public.workflow_run_events | uq_workflow_run_events_dedupe | btree | run_id, dedupe_key | sim | sim | `(dedupe_key IS NOT NULL)` |
| public.workflow_run_events | workflow_run_events_pkey | btree | id | sim | sim |  |
| public.workflow_runs | idx_workflow_runs_active | btree | created_at | não | sim | `(status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text]))` |
| public.workflow_runs | idx_workflow_runs_claim | btree | status, locked_until | não | sim | `(status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text]))` |
| public.workflow_runs | idx_workflow_runs_org | btree | organization_id | não | sim |  |
| public.workflow_runs | idx_workflow_runs_running | btree | workflow_id, started_at | não | sim | `(status = 'running'::text)` |
| public.workflow_runs | idx_workflow_runs_status | btree | status | não | sim |  |
| public.workflow_runs | idx_workflow_runs_user_id | btree | user_id | não | sim |  |
| public.workflow_runs | idx_workflow_runs_waiting_until | btree | waiting_until | não | sim | `((status = 'paused'::text) AND (waiting_until IS NOT NULL))` |
| public.workflow_runs | idx_workflow_runs_workflow_id | btree | workflow_id | não | sim |  |
| public.workflow_runs | uq_workflow_runs_one_active | btree | workflow_id | sim | sim | `(status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text]))` |
| public.workflow_runs | workflow_runs_pkey | btree | id | sim | sim |  |
| public.workflows | idx_workflows_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` |
| public.workflows | idx_workflows_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` |
| public.workflows | idx_workflows_org | btree | organization_id | não | sim |  |
| public.workflows | idx_workflows_status | btree | status | não | sim |  |
| public.workflows | idx_workflows_user_created | btree | user_id, created_at | não | sim |  |
| public.workflows | idx_workflows_user_id | btree | user_id | não | sim |  |
| public.workflows | workflows_pkey | btree | id | sim | sim |  |
