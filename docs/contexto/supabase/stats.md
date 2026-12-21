# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 467.4 MB |
| schema public | 143.7 MB |
| schema _v3_audit | 424.0 KB |
| schema _mcp_audit_test | 32.0 KB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.audit_logs | ~23.7k | 44.3 MB | 29.1 MB | 8.2 MB | 6 | ~140 | ~16.8k | 2026-12-18 |
| public.qa_reaper_runs | ~43.2k | 26.5 MB | 13.3 MB | 13.2 MB | ~4.3k | ~10 | ~1.5k | 2026-12-18 |
| public.cron_http_archive | ~93.7k | 16.1 MB | 9.8 MB | 6.2 MB | ~3.5k | ~20 | ~1.8M | 2026-12-21 |
| public.api_request_logs | ~27.4k | 11.5 MB | 5.0 MB | 6.5 MB | 0 | ~8.3k | ~8.4k | 2026-12-18 |
| public.circuit_breaker_snapshots | ~66.5k | 8.2 MB | 5.6 MB | 2.5 MB | ~40 | ~40 | 2 | 2026-12-17 |
| public.db_health_snapshots | ~8.6k | 7.5 MB | 4.6 MB | 2.9 MB | ~1.2k | ~20 | ~41.6k | 2026-12-17 |
| public.api_latency_snapshots | ~12.7k | 4.1 MB | 1.7 MB | 2.4 MB | 0 | ~340 | ~39.8k | 2026-12-14 |
| public.notifications | ~6.4k | 3.8 MB | 2.5 MB | 1.3 MB | 0 | ~390 | ~21.8k | 2026-12-16 |
| public.mirror_suppliers | ~1.9k | 3.5 MB | 2.5 MB | 640.0 KB | 0 | ~40 | ~56.4k | 2026-12-21 |
| public.scrape_results | ~1.7k | 2.5 MB | 2.0 MB | 440.0 KB | 0 | ~30 | ~1.2k | 2026-12-17 |
| public.dlq_health_snapshots | ~6.2k | 1.8 MB | 672.0 KB | 1.1 MB | 0 | ~2.2k | ~6.4k | 2026-12-17 |
| public.mirror_contacts | ~1.8k | 1.8 MB | 1.4 MB | 320.0 KB | 0 | ~10 | ~39.9k | 2026-12-21 |
| public.companies | ~90 | 1.1 MB | 280.0 KB | 800.0 KB | ~40 | ~4k | ~10.5k | 2026-12-21 |
| public.mirror_carriers | ~390 | 640.0 KB | 464.0 KB | 136.0 KB | 0 | ~40 | ~11.3k | 2026-12-21 |
| public.lusha_contacts | ~10 | 496.0 KB | 16.0 KB | 448.0 KB | ~40 | ~33.2k | ~78k |  |
| _v3_audit.main | ~5k | 424.0 KB | 256.0 KB | 128.0 KB | 0 | ~30 | 4 | 2026-07-24 |
| public.pg_net_health_snapshots | ~1.4k | 400.0 KB | 160.0 KB | 208.0 KB | 0 | 8 | ~30 | 2026-12-17 |
| public.automation_steps | ~560 | 384.0 KB | 224.0 KB | 120.0 KB | ~110 | ~1.1k | ~620 | 2026-12-19 |
| public.workflow_runs | ~100 | 344.0 KB | 152.0 KB | 152.0 KB | ~40 | ~130 | ~34.9k | 2026-12-20 |
| public.workflow_run_events | ~320 | 296.0 KB | 80.0 KB | 184.0 KB | 0 | ~20 | ~810 |  |
| public.scrape_jobs | ~80 | 288.0 KB | 56.0 KB | 192.0 KB | ~60 | ~1.1k | ~2.4k | 2026-12-14 |
| public.api_keys | 2 | 264.0 KB | 128.0 KB | 96.0 KB | ~20 | ~19.1k | ~29.1k | 2026-12-07 |
| public.scrape_queue | ~30 | 232.0 KB | 56.0 KB | 136.0 KB | ~40 | ~1.4k | ~1.1M | 2026-07-30 |
| public.api_rate_limits | ~180 | 224.0 KB | 32.0 KB | 160.0 KB | ~70 | ~30 | ~21k | 2026-12-20 |
| public.automation_execution_logs | 0 | 200.0 KB | 8.0 KB | 184.0 KB | ~10 | ~230 | ~20 |  |
| public.deals | 6 | 184.0 KB | 8.0 KB | 136.0 KB | ~10 | ~11.2k | ~120 | 2026-08-01 |
| public.vault_cookie_snapshots | ~490 | 176.0 KB | 56.0 KB | 88.0 KB | 0 | ~60 | ~120 |  |
| public.campaign_events | 0 | 168.0 KB | 8.0 KB | 152.0 KB | 5 | ~150 | ~50 |  |
| public.campaign_recipients | 0 | 168.0 KB | 8.0 KB | 152.0 KB | ~20 | ~900 | ~100 |  |
| public.stakeholders | 8 | 168.0 KB | 8.0 KB | 152.0 KB | ~20 | ~6.1k | ~190 |  |
| public.role_permissions | ~210 | 160.0 KB | 24.0 KB | 96.0 KB | 0 | ~20 | ~580 | 2026-12-06 |
| public.workflows | 4 | 152.0 KB | 16.0 KB | 104.0 KB | ~20 | ~1.6k | ~260 |  |
| public.intent_signals | ~10 | 144.0 KB | 16.0 KB | 96.0 KB | ~10 | ~70 | ~260 |  |
| public.lusha_search_sessions | 1 | 136.0 KB | 8.0 KB | 120.0 KB | ~30 | ~140 | ~50 |  |
| public.client_error_reports | ~10 | 128.0 KB | 32.0 KB | 64.0 KB | 1 | ~20 | 0 |  |
| public.mirror_employees | ~20 | 128.0 KB | 40.0 KB | 48.0 KB | ~20 | ~10 | ~710 | 2026-12-19 |
| public.web_scrape_queue | 0 | 128.0 KB | 8.0 KB | 112.0 KB | ~10 | ~327.1k | ~46.4k |  |
| public.instagram_scrape_queue | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 4 | ~526.8k | ~92.9k |  |
| public.vault_cookie_alert_history | ~240 | 120.0 KB | 32.0 KB | 56.0 KB | 0 | ~70 | ~430 |  |
| public.webhook_deliveries | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~83.2k | ~110.9k | 2026-08-31 |
| public.company_score_history | ~170 | 112.0 KB | 32.0 KB | 48.0 KB | 0 | 5 | 0 |  |
| public.campaigns | 3 | 104.0 KB | 8.0 KB | 88.0 KB | ~20 | ~26.9k | ~4.7k |  |
| public.organization_members | 7 | 104.0 KB | 8.0 KB | 88.0 KB | ~40 | ~53.8k | ~3.5k |  |
| public.api_org_rate_limits | ~180 | 96.0 KB | 32.0 KB | 32.0 KB | ~70 | 9 | ~14.8k | 2026-12-21 |
| public.campaign_messages | 0 | 96.0 KB | 0 B | 88.0 KB | 0 | ~40 | ~5.6k |  |
| public.webhooks | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~30 | ~4.9k |  |
| public.email_sync_log | 0 | 88.0 KB | 0 B | 80.0 KB | 0 | ~140 | ~30 |  |
| public.places_api_usage | 1 | 88.0 KB | 8.0 KB | 48.0 KB | ~10 | ~10 | ~100 | 2026-12-19 |
| public.qa_test_runs | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~20 | 4 |  |
| public.api_latency_alert_history | ~100 | 80.0 KB | 16.0 KB | 32.0 KB | ~10 | ~50 | ~1.2k |  |
| public.auth_rate_limits | 0 | 80.0 KB | 8.0 KB | 48.0 KB | 8 | ~120 | ~40 | 2026-12-19 |
| public.cnpj_enrich_queue | 9 | 80.0 KB | 8.0 KB | 64.0 KB | ~40 | ~10.9k | ~137k |  |
| public.dashboard_layouts | 1 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~30 | ~20 |  |
| public.deal_predictions | 6 | 80.0 KB | 8.0 KB | 64.0 KB | 6 | ~30 | ~200 |  |
| public.deal_stages | ~10 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~1.9k | ~510 |  |
| public.email_suppressions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~20 | ~90 |  |
| public.lead_scores | 8 | 80.0 KB | 8.0 KB | 64.0 KB | 8 | ~30 | ~260 |  |
| public.scheduled_reports | ~30 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~710 | ~60 |  |
| public.sla_autotune_runs | ~110 | 80.0 KB | 16.0 KB | 32.0 KB | 0 | ~20 | ~30 |  |
| public.campaign_replies | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~20 | ~20 |  |
| public.apollo_search_cache | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~30 |  |
| public.changelog_entries | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~20 |  |
| public.circuit_breaker_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~20 | ~4.8k |  |
| public.company_lifecycle_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 7 | 0 |  |
| public.deal_activities | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~20 | ~510 |  |
| public.deal_lost_reasons | ~60 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~60 |  |
| public.dlq_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~10 | ~20 |  |
| public.email_templates | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~20 |  |
| public.idempotency_keys | 3 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~1k | 2 |  |
| public.ip_allowlist | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | ~10 | ~50 |  |
| public.oracle_rate_limits | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~10 | ~50 |  |
| public.pii_redaction_rules | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 7 | ~870 |  |
| public.scrape_worker_state | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~30 | ~278.9k | ~110 | 2026-12-21 |
| public.sla_snapshots | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~10 | 3 |  |
| public.web_scrape_dead_letter | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~5k | ~30 |  |
| public.email_accounts | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~41.6k | ~40.4k |  |
| public.satisfaction_responses | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~10 | ~10 |  |
| public.cnpj_enrich_cache | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~10 | 4 |  |
| public.deal_tasks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~3.1k | ~30 |  |
| public.feature_flags | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~1.1k | ~422.5k |  |
| public.job_exports | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~80 |  |
| public.lusha_dm_search_history | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~20 |  |
| public.next_best_actions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~10 | ~10 |  |
| public.organizations | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~50 | ~2.3k | ~128.9k |  |
| public.partition_policies | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~160 | 4 |  |
| public.queue_sla_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 2 | 8 | 6 |  |
| public.retry_policy_advisories | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~20 |  |
| public.scrape_dead_letter | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~24.2k | ~20 |  |
| public.company_reviews | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~60 |  |
| public.enrichment_provider_runs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 7 | 0 |  |
| public.incidents | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 8 |  |
| public.ipc_config | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~1k | ~220 |  |
| public.message_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 4 | ~2.1k |  |
| public.partition_advisories | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 1 |  |
| public.push_subscriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 4 | 0 |  |
| public.qa_ingest_tokens | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 8 | 0 |  |
| public.reaper_alert_settings | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~1.5k | 2 |  |
| public.sales_goals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 7 |  |
| public.user_roles | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~30 | ~18k |  |
| public.web_scrape_results | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~20 |  |
| _mcp_audit_test.t1 | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~20 | 4 |  |
| public.account_deletion_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 6 | 0 |  |
| public.api_latency_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~3.7k | ~13.1k |  |
| public.apollo_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 8 | 9 | ~20 |  |
| public.audit_log_stream_deliveries | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.automation_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~120 |  |
| public.bi_embed_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.bulk_imports | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 7 | 8 |  |
| public.circuit_breakers | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~18.9k | ~35.7k |  |
| public.cnpj_enrich_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~10 | ~90 |  |
| public.cron_job_esperado | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | 3 | ~23.5k |  |
| public.data_subject_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 9 | 8 |  |
| public.dlq_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~1.9k | ~6.4k |  |
| public.health_checks | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~70 | 0 |  |
| public.instagram_scrape_results | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.lead_score_models | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | ~60 |  |
| public.lusha_credit_usage_log | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 7 |  |
| public.message_channels | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.mirror_origins | 2 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~4.2k | ~70 |  |
| public.oauth_sandbox_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~1k | 7 |  |
| public.org_retry_policies | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.org_scrape_rate_limits | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~10 | ~20 |  |
| public.organization_invites | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~20 |  |
| public.profiles | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~10 | ~20 | ~590 |  |
| public.queue_sla_defaults | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~30 | ~90 |  |
| public.scheduled_report_runs | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | 1 |  |
| public.sla_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~740 | 2 |  |
| public.teams | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.agent_chat_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 8 |  |
| public.audit_log_streams | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~1.6k | 0 |  |
| public.campaign_meetings | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 5 | 0 |  |
| public.campaign_warmup_state | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 8 | 8 |  |
| public.circuit_breaker_alert_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | 9 | ~8.6k |  |
| public.instagram_scrape_dead_letter | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~4k | ~20 |  |
| public.oauth_state_nonces | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.org_credit_budgets | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 5 | 6 |  |
| public.org_function_rate_limits | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 4 | 0 |  |
| public.org_integrations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 9 | ~40 |  |
| public.org_proxies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~20 |  |
| public.org_violation_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~20 |  |
| public.reaper_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.robots_cache | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.satisfaction_surveys | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 7 | 7 |  |
| public.sla_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 9 | 0 |  |
| public.team_members | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.warmup_profiles | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 7 | 7 |  |
| public.enrichment_provider_pricing | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | 4 | 0 |  |
| public.org_violation_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~10 | ~20 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_companies_location_trgm | public.companies | 128.0 KB |
| idx_companies_name_trgm | public.companies | 88.0 KB |
| idx_mirror_contacts_company | public.mirror_contacts | 104.0 KB |
| idx_mirror_suppliers_cnpj | public.mirror_suppliers | 136.0 KB |
| idx_mirror_suppliers_nome | public.mirror_suppliers | 168.0 KB |


## Storage

_nenhum_


## Auth (agregados)

| métrica | valor |
|---|---|
| usuários (~) | 3 |
| confirmados (~) | 2 |
| criados últimos 30d (~) | 1 |

| provider | usuários (~) |
|---|---|
| email | 9 |
| google | 1 |


## Consultas mais custosas (pg_stat_statements, desde o último reset)
| role | chamadas (~) | total ms (~) | média ms | query |
|---|---|---|---|---|
| postgres | ~3.8k | ~34.1M | 9023.75 | `select archive_cron_http_results() as resultado -- source: POST /v1/projects/:ref/database/query -- user: scoped_pat:c3341510-cd5e-4153-86d1-814c0a1a1a73 -- date: 2026-11-25T12:43:45.069Z` |
| postgres | ~207.7k | ~5.5M | 26.25 | `SELECT public.reap_stuck_queue_tasks($1)` |
| postgres | ~930 | ~2M | 2095.70 | `WITH cp AS MATERIALIZED ( SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges WHERE grantee NOT IN ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,` |
| postgres | ~41.5k | ~1.9M | 45.63 | `SELECT public.capture_db_health_snapshot()` |
| postgres | ~460 | ~1.7M | 3775.20 | `select public.verificar_crons_parados()` |
| postgres | ~227.6k | ~1.4M | 6.10 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=concat($3,now(),$4)::jsonb)` |
| postgres | ~940 | ~1.3M | 1371.71 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| postgres | ~356.6k | ~1.1M | 2.99 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=$3::jsonb)` |
| postgres | ~164.6k | ~718.1k | 4.36 | `SELECT net.http_get(url:=$1,headers:=$2::jsonb)` |
| service_role | ~7.8k | ~637.5k | 82.17 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_limit", "_after", "_table_name", "_action" FROM json_to_record(pgrst_payload.json_data) AS ` |
| postgres | ~94.9k | ~583.2k | 6.15 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=jsonb_build_object($3,$4,$5,now()))` |
| service_role | ~7.7k | ~514.8k | 66.49 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_table_name", "_limit", "_offset", "_name", "_sector" FROM json_to_record(pgrst_payload.json` |
| postgres | ~56.8k | ~438.5k | 7.72 | `select net.http_post( url:=$1, headers:=($2::jsonb \|\| jsonb_build_object($3, (select decrypted_secret from vault.decrypted_secrets where name = $4), $5, $6 \|\| (select decrypted_secret from vault.decrypted_secrets where n` |
| postgres | ~51.3k | ~356.6k | 6.95 | `SELECT net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, (select decrypted_secret from vault.decrypted_secrets where name = $5), $6, $7 \|\| (select decrypted_secret from vault.decrypted_secrets where na` |
| postgres | ~40.8k | ~328.3k | 8.05 | `select net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, (select decrypted_secret from vault.decrypted_secrets where name = $5), $6, $7 \|\| (select decrypted_secret from vault.decrypted_secrets where na` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 14 |
| pgbouncer | idle | 2 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | active | 1 |
| supabase_admin | idle | 4 |
| supabase_admin |  | 1 |
| supabase_storage_admin | idle | 1 |
