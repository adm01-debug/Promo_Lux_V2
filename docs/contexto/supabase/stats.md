# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 602.8 MB |
| schema public | 269.9 MB |
| schema _v3_audit | 424.0 KB |
| schema _mcp_audit_test | 32.0 KB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.audit_logs | ~55.1k | 106.3 MB | 80.2 MB | 13.5 MB | ~560 | ~340 | ~18.6k | 2026-12-24 |
| public.public_api_event_stream | ~52.3k | 56.1 MB | 49.1 MB | 5.6 MB | 0 | 3 | ~55.4k | 2026-12-24 |
| public.qa_reaper_runs | ~43.2k | 26.5 MB | 13.3 MB | 13.2 MB | ~8.6k | ~20 | ~1.6k | 2026-12-18 |
| public.cron_http_archive | ~94.1k | 16.4 MB | 10.0 MB | 6.4 MB | ~6.9k | ~20 | ~2.1M | 2026-12-24 |
| public.api_request_logs | ~33.5k | 16.4 MB | 7.8 MB | 8.5 MB | 0 | ~8.3k | ~9k | 2026-12-22 |
| public.circuit_breaker_snapshots | ~68.7k | 8.9 MB | 6.1 MB | 2.8 MB | ~2.3k | ~40 | 2 | 2026-12-24 |
| public.db_health_snapshots | ~8.8k | 7.5 MB | 4.6 MB | 2.9 MB | 0 | ~20 | ~42.5k | 2026-12-24 |
| public.api_latency_snapshots | ~14.1k | 4.6 MB | 1.9 MB | 2.7 MB | 0 | ~340 | ~43.1k | 2026-12-22 |
| public.notifications | ~7.2k | 4.3 MB | 2.9 MB | 1.4 MB | 0 | ~390 | ~24.6k | 2026-12-22 |
| public.mirror_suppliers | ~1.9k | 3.5 MB | 2.5 MB | 640.0 KB | 0 | ~60 | ~79.7k | 2026-12-24 |
| public.scrape_results | ~2.2k | 2.7 MB | 2.2 MB | 488.0 KB | 0 | ~30 | ~1.5k | 2026-12-17 |
| public.dlq_health_snapshots | ~7.7k | 2.2 MB | 824.0 KB | 1.4 MB | 0 | ~2.2k | ~8.1k | 2026-12-22 |
| public.mirror_contacts | ~1.9k | 1.9 MB | 1.5 MB | 344.0 KB | 0 | ~10 | ~52.3k | 2026-12-24 |
| public.companies | ~90 | 1.1 MB | 280.0 KB | 824.0 KB | 0 | ~4.1k | ~13k | 2026-12-24 |
| public.mirror_carriers | ~390 | 640.0 KB | 464.0 KB | 136.0 KB | 0 | ~60 | ~15.9k | 2026-12-24 |
| public.lusha_contacts | ~10 | 512.0 KB | 16.0 KB | 464.0 KB | ~40 | ~37.7k | ~91.4k |  |
| public.automation_steps | ~730 | 448.0 KB | 256.0 KB | 152.0 KB | ~70 | ~1.2k | ~760 | 2026-12-23 |
| _v3_audit.main | ~5k | 424.0 KB | 256.0 KB | 128.0 KB | 0 | ~30 | 4 | 2026-07-24 |
| public.pg_net_health_snapshots | ~1.4k | 424.0 KB | 176.0 KB | 216.0 KB | 0 | 9 | ~30 | 2026-12-17 |
| public.workflow_runs | ~120 | 384.0 KB | 192.0 KB | 152.0 KB | ~30 | ~130 | ~48.9k | 2026-12-24 |
| public.workflow_run_events | ~400 | 328.0 KB | 96.0 KB | 200.0 KB | 0 | ~20 | ~990 |  |
| public.scrape_jobs | ~110 | 296.0 KB | 64.0 KB | 192.0 KB | ~10 | ~1.1k | ~8.6k | 2026-12-23 |
| public.api_keys | 2 | 264.0 KB | 128.0 KB | 96.0 KB | ~30 | ~19.1k | ~34.6k | 2026-12-07 |
| public.scrape_queue | ~30 | 232.0 KB | 56.0 KB | 136.0 KB | ~40 | ~1.5k | ~1.2M | 2026-07-30 |
| public.api_rate_limits | ~180 | 224.0 KB | 32.0 KB | 160.0 KB | ~40 | ~40 | ~23.4k | 2026-12-24 |
| public.automation_execution_logs | 0 | 200.0 KB | 8.0 KB | 184.0 KB | ~10 | ~250 | ~20 |  |
| public.role_permissions | ~300 | 192.0 KB | 40.0 KB | 112.0 KB | 0 | ~20 | ~1.2k | 2026-12-24 |
| public.deals | 6 | 184.0 KB | 8.0 KB | 136.0 KB | ~10 | ~13.5k | ~130 | 2026-08-01 |
| public.vault_cookie_snapshots | ~490 | 176.0 KB | 56.0 KB | 88.0 KB | 0 | ~60 | ~120 |  |
| public.campaign_events | 0 | 168.0 KB | 8.0 KB | 152.0 KB | 5 | ~160 | ~50 |  |
| public.campaign_recipients | 0 | 168.0 KB | 8.0 KB | 152.0 KB | ~20 | ~1.1k | ~100 |  |
| public.stakeholders | 8 | 168.0 KB | 8.0 KB | 152.0 KB | ~20 | ~6.8k | ~200 |  |
| public.workflows | 4 | 152.0 KB | 16.0 KB | 104.0 KB | ~20 | ~1.9k | ~260 |  |
| public.company_score_history | ~240 | 144.0 KB | 40.0 KB | 72.0 KB | 0 | 7 | 6 |  |
| public.intent_signals | ~10 | 144.0 KB | 16.0 KB | 96.0 KB | ~10 | ~80 | ~300 |  |
| public.client_error_reports | ~50 | 136.0 KB | 40.0 KB | 64.0 KB | 1 | ~30 | 1 |  |
| public.lusha_search_sessions | 1 | 136.0 KB | 8.0 KB | 120.0 KB | ~30 | ~160 | ~50 |  |
| public.organization_members | 2 | 136.0 KB | 8.0 KB | 88.0 KB | 9 | ~67.9k | ~3.5k | 2026-12-24 |
| public.mirror_employees | ~20 | 128.0 KB | 40.0 KB | 48.0 KB | ~40 | ~10 | ~920 | 2026-12-22 |
| public.web_scrape_queue | 0 | 128.0 KB | 8.0 KB | 112.0 KB | ~10 | ~338.9k | ~46.4k |  |
| public.instagram_scrape_queue | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 4 | ~544.8k | ~92.9k |  |
| public.vault_cookie_alert_history | ~240 | 120.0 KB | 32.0 KB | 56.0 KB | 0 | ~70 | ~440 |  |
| public.webhook_deliveries | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~96.6k | ~128.7k | 2026-08-31 |
| public.campaigns | 3 | 104.0 KB | 8.0 KB | 88.0 KB | ~20 | ~27.4k | ~4.7k |  |
| public.api_org_rate_limits | ~180 | 96.0 KB | 32.0 KB | 32.0 KB | ~60 | ~10 | ~17.2k | 2026-12-24 |
| public.auth_rate_limits | ~20 | 96.0 KB | 8.0 KB | 48.0 KB | 2 | ~230 | ~90 | 2026-12-24 |
| public.campaign_messages | 0 | 96.0 KB | 0 B | 88.0 KB | 0 | ~40 | ~6.5k |  |
| public.login_attempts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | 8 | ~2.3k |  |
| public.webhooks | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~30 | ~5.9k |  |
| public.email_sync_log | 0 | 88.0 KB | 0 B | 80.0 KB | 0 | ~140 | ~30 |  |
| public.places_api_usage | 1 | 88.0 KB | 8.0 KB | 48.0 KB | ~40 | ~20 | ~120 | 2026-12-19 |
| public.qa_test_runs | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~20 | 4 |  |
| public.api_latency_alert_history | ~100 | 80.0 KB | 16.0 KB | 32.0 KB | ~10 | ~50 | ~1.2k |  |
| public.cnpj_enrich_queue | 9 | 80.0 KB | 8.0 KB | 64.0 KB | ~40 | ~24.3k | ~150.3k |  |
| public.dashboard_layouts | 1 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~30 | ~20 |  |
| public.deal_predictions | 6 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~30 | ~220 |  |
| public.deal_stages | ~10 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~2.6k | ~510 |  |
| public.email_suppressions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~30 | ~90 |  |
| public.lead_scores | 8 | 80.0 KB | 8.0 KB | 64.0 KB | ~20 | ~40 | ~290 |  |
| public.organizations | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~10 | ~16.6k | ~145.7k | 2026-12-24 |
| public.scheduled_reports | ~30 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~820 | ~60 |  |
| public.sla_autotune_runs | ~110 | 80.0 KB | 16.0 KB | 32.0 KB | 0 | ~20 | ~30 |  |
| public.campaign_replies | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~30 | ~20 |  |
| public.apollo_search_cache | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~30 |  |
| public.changelog_entries | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~20 |  |
| public.circuit_breaker_alert_history | ~50 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~20 | ~5.7k |  |
| public.company_lifecycle_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 9 | 6 |  |
| public.deal_activities | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~20 | ~550 |  |
| public.deal_lost_reasons | ~60 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~30 | ~60 |  |
| public.dlq_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~20 | ~20 |  |
| public.email_templates | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~20 |  |
| public.idempotency_keys | 3 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~1.1k | 2 |  |
| public.ip_allowlist | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | ~10 | ~50 |  |
| public.mirror_origins | 2 | 64.0 KB | 8.0 KB | 16.0 KB | ~20 | ~4.3k | ~70 | 2026-12-22 |
| public.oracle_rate_limits | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~50 |  |
| public.pii_redaction_rules | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 9 | ~870 |  |
| public.scrape_worker_state | 1 | 64.0 KB | 8.0 KB | 16.0 KB | 4 | ~284.9k | ~110 | 2026-12-24 |
| public.sla_snapshots | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~20 | 3 |  |
| public.web_scrape_dead_letter | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~5.7k | ~130 |  |
| public.deal_tasks | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~4k | ~40 |  |
| public.email_accounts | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~42.5k | ~42.3k |  |
| public.satisfaction_responses | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~20 | ~20 |  |
| public.scheduled_report_runs | 0 | 56.0 KB | 8.0 KB | 40.0 KB | 0 | ~10 | ~850 |  |
| public.cnpj_enrich_cache | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~10 | 4 |  |
| public.deal_task_calendar_links | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | 5 | 0 |  |
| public.feature_flags | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~1.2k | ~432.2k |  |
| public.job_exports | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~90 |  |
| public.lusha_dm_search_history | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~20 |  |
| public.next_best_actions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~10 | ~10 |  |
| public.partition_policies | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~160 | 4 |  |
| public.plans | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | 3 | 6 |  |
| public.queue_sla_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 2 | ~10 | 6 |  |
| public.retry_policy_advisories | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~30 |  |
| public.scrape_dead_letter | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~24.7k | ~30 |  |
| public.company_reviews | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~70 |  |
| public.enrichment_provider_runs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 0 |  |
| public.incidents | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~10 |  |
| public.ipc_config | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~1.1k | ~270 |  |
| public.message_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | ~3k |  |
| public.organization_invites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~20 |  |
| public.partition_advisories | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 1 |  |
| public.push_subscriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 6 | 5 |  |
| public.qa_ingest_tokens | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 4 |  |
| public.reaper_alert_settings | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~1.6k | 2 |  |
| public.sales_goals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | ~10 |  |
| public.user_roles | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~30 | ~18.4k |  |
| public.web_scrape_results | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~30 |  |
| _mcp_audit_test.t1 | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~20 | 4 |  |
| public.account_deletion_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 8 | 2 |  |
| public.api_latency_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~4k | ~14.6k |  |
| public.apollo_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 8 | ~10 | ~20 |  |
| public.audit_log_stream_deliveries | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 6 | 0 |  |
| public.automation_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~150 |  |
| public.bi_embed_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 5 | 0 |  |
| public.bulk_imports | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 9 | ~10 |  |
| public.circuit_breakers | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~20.8k | ~36.5k |  |
| public.cnpj_enrich_rate_state | 1 | 32.0 KB | 8.0 KB | 16.0 KB | ~50 | ~10 | ~100 |  |
| public.consent_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 7 | 6 |  |
| public.cron_job_esperado | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | 5 | ~27.7k |  |
| public.data_subject_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~10 |  |
| public.dlq_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~2.2k | ~7.2k |  |
| public.health_checks | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~80 | 0 |  |
| public.instagram_scrape_results | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.lead_score_models | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 7 | ~90 |  |
| public.lusha_credit_usage_log | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 9 |  |
| public.message_channels | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | 1 |  |
| public.oauth_sandbox_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~1.1k | 7 |  |
| public.org_retry_policies | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.org_scrape_rate_limits | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~10 | ~20 |  |
| public.profiles | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~20 | ~640 |  |
| public.queue_sla_defaults | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~30 | ~90 |  |
| public.sla_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~820 | 2 |  |
| public.teams | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 7 | 0 |  |
| public.agent_chat_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 8 |  |
| public.audit_log_streams | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~2.5k | 0 |  |
| public.campaign_meetings | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 6 | 6 |  |
| public.campaign_warmup_state | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~10 |  |
| public.circuit_breaker_alert_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~10 | ~9.5k |  |
| public.instagram_scrape_dead_letter | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~4.7k | ~120 |  |
| public.oauth_state_nonces | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 4 |  |
| public.org_credit_budgets | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 7 | 7 |  |
| public.org_function_rate_limits | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 6 | 0 |  |
| public.org_integrations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~60 |  |
| public.org_proxies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~20 |  |
| public.org_violation_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~20 |  |
| public.reaper_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.robots_cache | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.satisfaction_surveys | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 9 |  |
| public.sla_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.team_members | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 4 | 0 |  |
| public.warmup_profiles | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 8 | 9 |  |
| public.enrichment_provider_pricing | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | 9 | 0 |  |
| public.org_violation_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~10 | ~20 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_companies_location_trgm | public.companies | 128.0 KB |
| idx_companies_name_trgm | public.companies | 88.0 KB |
| idx_mirror_contacts_company | public.mirror_contacts | 104.0 KB |
| idx_mirror_suppliers_cnpj | public.mirror_suppliers | 136.0 KB |
| idx_public_api_event_stream_org_seq | public.public_api_event_stream | 2.2 MB |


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
| postgres | ~4.2k | ~34.8M | 8246.12 | `select archive_cron_http_results() as resultado -- source: POST /v1/projects/:ref/database/query -- user: scoped_pat:c3341510-cd5e-4153-86d1-814c0a1a1a73 -- date: 2026-11-25T12:43:45.069Z` |
| postgres | ~212.1k | ~5.7M | 27.06 | `SELECT public.reap_stuck_queue_tasks($1)` |
| postgres | ~1.3k | ~2.6M | 2068.25 | `WITH cp AS MATERIALIZED ( SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges WHERE grantee NOT IN ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,` |
| postgres | ~42.4k | ~2M | 46.42 | `SELECT public.capture_db_health_snapshot()` |
| postgres | ~540 | ~1.9M | 3507.88 | `select public.verificar_crons_parados()` |
| postgres | ~1.3k | ~1.9M | 1476.01 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| postgres | ~227.6k | ~1.4M | 6.10 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=concat($3,now(),$4)::jsonb)` |
| postgres | ~356.6k | ~1.1M | 2.99 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=$3::jsonb)` |
| postgres | ~164.6k | ~718.1k | 4.36 | `SELECT net.http_get(url:=$1,headers:=$2::jsonb)` |
| service_role | ~8.6k | ~668.7k | 77.32 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_limit", "_after", "_table_name", "_action" FROM json_to_record(pgrst_payload.json_data) AS ` |
| postgres | ~94.9k | ~583.2k | 6.15 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=jsonb_build_object($3,$4,$5,now()))` |
| service_role | ~8.6k | ~550.8k | 63.80 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_table_name", "_limit", "_offset", "_name", "_sector" FROM json_to_record(pgrst_payload.json` |
| postgres | ~62.7k | ~493.2k | 7.87 | `select net.http_post( url:=$1, headers:=($2::jsonb \|\| jsonb_build_object($3, (select decrypted_secret from vault.decrypted_secrets where name = $4), $5, $6 \|\| (select decrypted_secret from vault.decrypted_secrets where n` |
| postgres | ~50.8k | ~416.6k | 8.21 | `select net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, (select decrypted_secret from vault.decrypted_secrets where name = $5), $6, $7 \|\| (select decrypted_secret from vault.decrypted_secrets where na` |
| postgres | ~56.8k | ~400.2k | 7.05 | `SELECT net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, (select decrypted_secret from vault.decrypted_secrets where name = $5), $6, $7 \|\| (select decrypted_secret from vault.decrypted_secrets where na` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 6 |
| pgbouncer | idle | 2 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | active | 1 |
| supabase_admin | idle | 7 |
| supabase_admin |  | 1 |
| supabase_storage_admin | idle | 1 |
