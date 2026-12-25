# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 632.3 MB |
| schema public | 299.2 MB |
| schema _v3_audit | 424.0 KB |
| schema _mcp_audit_test | 32.0 KB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.audit_logs | ~61.6k | 123.8 MB | 94.8 MB | 14.9 MB | 0 | ~400 | ~19k | 2026-12-25 |
| public.public_api_event_stream | ~59k | 66.3 MB | 58.1 MB | 6.5 MB | ~2.9k | 3 | ~66.7k | 2026-12-24 |
| public.qa_reaper_runs | ~44.2k | 26.5 MB | 13.3 MB | 13.2 MB | ~1.4k | ~20 | ~1.7k | 2026-12-24 |
| public.api_request_logs | ~33.6k | 17.5 MB | 8.5 MB | 8.9 MB | 0 | ~8.3k | ~9.1k | 2026-12-25 |
| public.cron_http_archive | ~94.1k | 16.4 MB | 10.0 MB | 6.4 MB | ~13.2k | ~20 | ~2.1M | 2026-12-24 |
| public.circuit_breaker_snapshots | ~69.1k | 8.9 MB | 6.1 MB | 2.8 MB | ~4.6k | ~40 | 3 | 2026-12-24 |
| public.db_health_snapshots | ~8.8k | 7.5 MB | 4.6 MB | 2.9 MB | ~290 | ~20 | ~42.6k | 2026-12-24 |
| public.api_latency_snapshots | ~14.1k | 4.6 MB | 1.9 MB | 2.7 MB | ~270 | ~340 | ~43.6k | 2026-12-22 |
| public.notifications | ~7.2k | 4.4 MB | 2.9 MB | 1.4 MB | 0 | ~390 | ~25k | 2026-12-22 |
| public.mirror_suppliers | ~1.9k | 3.5 MB | 2.5 MB | 640.0 KB | 0 | ~60 | ~83.6k | 2026-12-25 |
| public.scrape_results | ~2.2k | 2.8 MB | 2.3 MB | 496.0 KB | 0 | ~30 | ~1.6k | 2026-12-17 |
| public.dlq_health_snapshots | ~8.5k | 2.3 MB | 896.0 KB | 1.4 MB | ~670 | ~2.2k | ~8.9k | 2026-12-22 |
| public.mirror_contacts | ~1.9k | 1.9 MB | 1.5 MB | 344.0 KB | 0 | ~10 | ~55.1k | 2026-12-25 |
| public.companies | ~90 | 1.1 MB | 280.0 KB | 848.0 KB | ~60 | ~4.1k | ~13.6k | 2026-12-24 |
| public.mirror_carriers | ~390 | 640.0 KB | 464.0 KB | 136.0 KB | 0 | ~60 | ~16.7k | 2026-12-25 |
| public.lusha_contacts | ~10 | 512.0 KB | 16.0 KB | 464.0 KB | ~40 | ~38.4k | ~93.4k |  |
| public.automation_steps | ~730 | 472.0 KB | 280.0 KB | 152.0 KB | ~100 | ~1.2k | ~810 | 2026-12-23 |
| _v3_audit.main | ~5k | 424.0 KB | 256.0 KB | 128.0 KB | 0 | ~30 | 4 | 2026-07-24 |
| public.pg_net_health_snapshots | ~1.4k | 424.0 KB | 176.0 KB | 216.0 KB | 0 | ~10 | ~30 | 2026-12-17 |
| public.workflow_runs | ~130 | 384.0 KB | 192.0 KB | 152.0 KB | ~70 | ~130 | ~51k | 2026-12-24 |
| public.workflow_run_events | ~490 | 328.0 KB | 96.0 KB | 200.0 KB | 0 | ~20 | ~1k |  |
| public.scrape_jobs | ~110 | 296.0 KB | 64.0 KB | 192.0 KB | ~20 | ~1.1k | ~10.1k | 2026-12-23 |
| public.api_keys | 2 | 232.0 KB | 96.0 KB | 96.0 KB | ~30 | ~19.1k | ~35.5k | 2026-12-24 |
| public.scrape_queue | ~30 | 232.0 KB | 56.0 KB | 136.0 KB | ~40 | ~1.5k | ~1.2M | 2026-07-30 |
| public.api_rate_limits | ~170 | 224.0 KB | 32.0 KB | 160.0 KB | 0 | ~40 | ~23.8k | 2026-12-25 |
| public.automation_execution_logs | 0 | 200.0 KB | 8.0 KB | 184.0 KB | ~10 | ~280 | ~20 |  |
| public.deals | 6 | 192.0 KB | 8.0 KB | 144.0 KB | ~20 | ~14.1k | ~130 | 2026-08-01 |
| public.role_permissions | ~220 | 184.0 KB | 24.0 KB | 120.0 KB | 0 | ~20 | ~3.5k | 2026-12-25 |
| public.vault_cookie_snapshots | ~490 | 176.0 KB | 56.0 KB | 88.0 KB | 0 | ~60 | ~120 |  |
| public.campaign_events | 0 | 168.0 KB | 8.0 KB | 152.0 KB | 5 | ~170 | ~50 |  |
| public.campaign_recipients | 0 | 168.0 KB | 8.0 KB | 152.0 KB | ~20 | ~1.2k | ~100 |  |
| public.stakeholders | 8 | 168.0 KB | 8.0 KB | 152.0 KB | ~40 | ~7k | ~200 |  |
| public.workflows | 4 | 152.0 KB | 16.0 KB | 104.0 KB | ~20 | ~1.9k | ~330 |  |
| public.company_score_history | ~240 | 144.0 KB | 40.0 KB | 72.0 KB | 0 | 7 | ~30 |  |
| public.intent_signals | ~10 | 144.0 KB | 16.0 KB | 96.0 KB | ~10 | ~80 | ~320 |  |
| public.client_error_reports | ~50 | 136.0 KB | 40.0 KB | 64.0 KB | 1 | ~30 | ~40 |  |
| public.lusha_search_sessions | 1 | 136.0 KB | 8.0 KB | 120.0 KB | ~30 | ~180 | ~50 |  |
| public.organization_members | 2 | 136.0 KB | 8.0 KB | 88.0 KB | 0 | ~69.3k | ~3.6k | 2026-12-25 |
| public.organizations_deleted_audit | 0 | 136.0 KB | 8.0 KB | 32.0 KB | 4 | 4 | 4 |  |
| public.mirror_employees | ~20 | 128.0 KB | 40.0 KB | 48.0 KB | ~40 | ~20 | ~950 | 2026-12-22 |
| public.web_scrape_queue | 0 | 128.0 KB | 8.0 KB | 112.0 KB | ~10 | ~341k | ~46.4k |  |
| public.instagram_scrape_queue | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 4 | ~547.5k | ~92.9k |  |
| public.vault_cookie_alert_history | ~240 | 120.0 KB | 32.0 KB | 56.0 KB | 0 | ~70 | ~440 |  |
| public.webhook_deliveries | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~98.6k | ~131.4k | 2026-08-31 |
| public.campaigns | 3 | 104.0 KB | 8.0 KB | 88.0 KB | ~20 | ~27.5k | ~4.7k |  |
| public.api_org_rate_limits | ~170 | 96.0 KB | 32.0 KB | 32.0 KB | 0 | ~10 | ~17.6k | 2026-12-25 |
| public.auth_rate_limits | ~20 | 96.0 KB | 8.0 KB | 48.0 KB | ~20 | ~240 | ~90 | 2026-12-24 |
| public.campaign_messages | 0 | 96.0 KB | 0 B | 88.0 KB | 0 | ~40 | ~6.6k |  |
| public.circuit_breaker_alert_history | ~50 | 96.0 KB | 16.0 KB | 48.0 KB | 1 | ~20 | ~5.9k |  |
| public.login_attempts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | 9 | ~6.4k |  |
| public.webhooks | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~30 | ~6.2k |  |
| public.email_sync_log | 0 | 88.0 KB | 0 B | 80.0 KB | 0 | ~160 | ~30 |  |
| public.places_api_usage | 1 | 88.0 KB | 8.0 KB | 48.0 KB | ~40 | ~40 | ~130 | 2026-12-19 |
| public.qa_test_runs | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~20 | 4 |  |
| public.api_latency_alert_history | ~100 | 80.0 KB | 16.0 KB | 32.0 KB | ~10 | ~50 | ~1.3k |  |
| public.cnpj_enrich_queue | 9 | 80.0 KB | 8.0 KB | 64.0 KB | ~50 | ~26.4k | ~152.4k |  |
| public.dashboard_layouts | 1 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~60 | ~20 |  |
| public.deal_predictions | 6 | 80.0 KB | 8.0 KB | 64.0 KB | 6 | ~60 | ~220 |  |
| public.deal_stages | ~10 | 80.0 KB | 8.0 KB | 64.0 KB | ~20 | ~2.9k | ~510 |  |
| public.email_suppressions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~30 | ~120 |  |
| public.lead_scores | 8 | 80.0 KB | 8.0 KB | 64.0 KB | 8 | ~70 | ~300 |  |
| public.organizations | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~30 | ~29.1k | ~145.7k | 2026-12-24 |
| public.scheduled_reports | ~30 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~860 | ~60 |  |
| public.sla_autotune_runs | ~110 | 80.0 KB | 16.0 KB | 32.0 KB | 0 | ~30 | ~30 |  |
| public.campaign_replies | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~30 | ~40 |  |
| public.apollo_search_cache | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~30 |  |
| public.changelog_entries | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~20 |  |
| public.company_lifecycle_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | 9 | ~30 |  |
| public.deal_activities | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~20 | ~580 |  |
| public.deal_lost_reasons | ~60 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~70 | ~60 |  |
| public.dlq_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~20 | ~50 |  |
| public.email_templates | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~50 |  |
| public.idempotency_keys | 3 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~1.1k | 2 |  |
| public.ip_allowlist | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | ~10 | ~70 |  |
| public.mirror_origins | 2 | 64.0 KB | 8.0 KB | 16.0 KB | ~20 | ~4.3k | ~70 | 2026-12-22 |
| public.oracle_rate_limits | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~70 |  |
| public.pii_redaction_rules | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 9 | ~900 |  |
| public.scrape_worker_state | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~30 | ~285.8k | ~110 | 2026-12-25 |
| public.sla_snapshots | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~20 | 3 |  |
| public.web_scrape_dead_letter | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~5.8k | ~310 |  |
| public.deal_tasks | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~4.1k | ~60 |  |
| public.email_accounts | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~42.6k | ~42.6k |  |
| public.satisfaction_responses | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~20 | ~50 |  |
| public.scheduled_report_runs | 0 | 56.0 KB | 8.0 KB | 40.0 KB | 0 | ~10 | ~1k |  |
| public.cnpj_enrich_cache | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~10 | 4 |  |
| public.deal_task_calendar_links | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | 5 | 0 |  |
| public.feature_flags | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~1.2k | ~433.7k |  |
| public.job_exports | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~120 |  |
| public.lusha_dm_search_history | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~40 |  |
| public.next_best_actions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~10 | ~50 |  |
| public.partition_policies | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~160 | 4 |  |
| public.plans | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | 4 | 6 |  |
| public.queue_sla_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 2 | ~10 | 6 |  |
| public.retry_policy_advisories | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~60 |  |
| public.scrape_dead_letter | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~24.7k | ~40 |  |
| public.company_reviews | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~100 |  |
| public.enrichment_provider_runs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | ~20 |  |
| public.incidents | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~10 |  |
| public.ipc_config | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~1.1k | ~320 |  |
| public.message_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | ~3.1k |  |
| public.organization_invites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~50 |  |
| public.partition_advisories | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 1 |  |
| public.push_subscriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 6 | ~20 |  |
| public.qa_ingest_tokens | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 4 |  |
| public.reaper_alert_settings | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~1.6k | 2 |  |
| public.sales_goals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | ~40 |  |
| public.user_roles | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~30 | ~18.5k |  |
| public.web_scrape_results | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~50 |  |
| _mcp_audit_test.t1 | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~20 | 4 |  |
| public.account_deletion_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 9 | 3 |  |
| public.api_latency_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~4k | ~14.9k |  |
| public.apollo_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 8 | ~10 | ~20 |  |
| public.audit_log_stream_deliveries | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 6 | ~20 |  |
| public.automation_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~180 |  |
| public.bi_embed_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.bulk_imports | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 9 | ~40 |  |
| public.circuit_breakers | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~21.1k | ~36.6k |  |
| public.cnpj_enrich_rate_state | 1 | 32.0 KB | 8.0 KB | 16.0 KB | ~50 | ~20 | ~100 |  |
| public.consent_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~30 |  |
| public.cron_job_esperado | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | 5 | ~28.3k |  |
| public.data_subject_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~40 |  |
| public.dlq_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~2.2k | ~7.4k |  |
| public.health_checks | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~80 | 0 |  |
| public.instagram_scrape_results | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~50 |  |
| public.lead_score_models | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 7 | ~110 |  |
| public.lusha_credit_usage_log | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.message_channels | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.oauth_sandbox_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~1.1k | ~20 |  |
| public.org_retry_policies | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~50 |  |
| public.org_scrape_rate_limits | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~10 | ~50 |  |
| public.profiles | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~30 | ~20 | ~700 |  |
| public.queue_sla_defaults | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~30 | ~90 |  |
| public.sla_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~830 | 2 |  |
| public.teams | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.agent_chat_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~20 |  |
| public.audit_log_streams | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~2.6k | ~20 |  |
| public.campaign_meetings | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~30 |  |
| public.campaign_warmup_state | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~40 |  |
| public.circuit_breaker_alert_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~10 | ~9.7k |  |
| public.instagram_scrape_dead_letter | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~4.7k | ~300 |  |
| public.oauth_state_nonces | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 4 |  |
| public.org_credit_budgets | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 7 | ~20 |  |
| public.org_function_rate_limits | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 7 | 0 |  |
| public.org_integrations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~80 |  |
| public.org_proxies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~50 |  |
| public.org_violation_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~50 |  |
| public.reaper_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.robots_cache | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.satisfaction_surveys | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~40 |  |
| public.sla_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.team_members | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 4 | ~20 |  |
| public.warmup_profiles | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 8 | ~40 |  |
| public.enrichment_provider_pricing | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~10 | ~20 |  |
| public.org_violation_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~10 | ~50 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_companies_location_trgm | public.companies | 128.0 KB |
| idx_companies_name_trgm | public.companies | 88.0 KB |
| idx_mirror_contacts_company | public.mirror_contacts | 104.0 KB |
| idx_mirror_suppliers_cnpj | public.mirror_suppliers | 136.0 KB |
| idx_public_api_event_stream_org_seq | public.public_api_event_stream | 2.5 MB |


## Storage

_nenhum_


## Auth (agregados)

| métrica | valor |
|---|---|
| usuários (~) | 5 |
| confirmados (~) | 4 |
| criados últimos 30d (~) | 3 |

| provider | usuários (~) |
|---|---|
| email | ~10 |
| google | 1 |


## Consultas mais custosas (pg_stat_statements, desde o último reset)
| role | chamadas (~) | total ms (~) | média ms | query |
|---|---|---|---|---|
| postgres | ~4.3k | ~35M | 8152.61 | `select archive_cron_http_results() as resultado -- source: POST /v1/projects/:ref/database/query -- user: scoped_pat:c3341510-cd5e-4153-86d1-814c0a1a1a73 -- date: 2026-11-25T12:43:45.069Z` |
| postgres | ~212.8k | ~5.8M | 27.18 | `SELECT public.reap_stuck_queue_tasks($1)` |
| postgres | ~1.3k | ~2.7M | 2066.89 | `WITH cp AS MATERIALIZED ( SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges WHERE grantee NOT IN ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,` |
| postgres | ~1.3k | ~2M | 1495.23 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| postgres | ~42.6k | ~2M | 46.49 | `SELECT public.capture_db_health_snapshot()` |
| postgres | ~550 | ~1.9M | 3473.48 | `select public.verificar_crons_parados()` |
| postgres | ~227.6k | ~1.4M | 6.10 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=concat($3,now(),$4)::jsonb)` |
| postgres | ~356.6k | ~1.1M | 2.99 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=$3::jsonb)` |
| postgres | ~164.6k | ~718.1k | 4.36 | `SELECT net.http_get(url:=$1,headers:=$2::jsonb)` |
| service_role | ~8.8k | ~674.2k | 76.75 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_limit", "_after", "_table_name", "_action" FROM json_to_record(pgrst_payload.json_data) AS ` |
| postgres | ~94.9k | ~583.2k | 6.15 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=jsonb_build_object($3,$4,$5,now()))` |
| service_role | ~8.8k | ~556.2k | 63.43 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_table_name", "_limit", "_offset", "_name", "_sector" FROM json_to_record(pgrst_payload.json` |
| postgres | ~63.6k | ~500.3k | 7.87 | `select net.http_post( url:=$1, headers:=($2::jsonb \|\| jsonb_build_object($3, (select decrypted_secret from vault.decrypted_secrets where name = $4), $5, $6 \|\| (select decrypted_secret from vault.decrypted_secrets where n` |
| postgres | ~52.3k | ~428.6k | 8.20 | `select net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, (select decrypted_secret from vault.decrypted_secrets where name = $5), $6, $7 \|\| (select decrypted_secret from vault.decrypted_secrets where na` |
| postgres | ~57.6k | ~406.2k | 7.06 | `SELECT net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, (select decrypted_secret from vault.decrypted_secrets where name = $5), $6, $7 \|\| (select decrypted_secret from vault.decrypted_secrets where na` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 7 |
| pgbouncer | idle | 2 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | idle | 1 |
| supabase_admin |  | 1 |
| supabase_storage_admin | idle | 1 |
