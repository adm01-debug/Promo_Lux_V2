# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 445.9 MB |
| schema public | 138.2 MB |
| schema _v3_audit | 424.0 KB |
| schema _mcp_audit_test | 32.0 KB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.audit_logs | ~23.7k | 41.3 MB | 26.6 MB | 7.6 MB | 6 | ~140 | ~16k | 2026-12-18 |
| public.qa_reaper_runs | ~43.2k | 26.5 MB | 13.3 MB | 13.2 MB | ~2.9k | ~10 | ~1.4k | 2026-12-18 |
| public.cron_http_archive | ~91.2k | 15.6 MB | 9.5 MB | 6.1 MB | ~4.1k | ~20 | ~1.7M | 2026-12-19 |
| public.api_request_logs | ~24.9k | 10.7 MB | 4.6 MB | 6.0 MB | 0 | ~8.3k | ~8.2k | 2026-12-18 |
| public.circuit_breaker_snapshots | ~60.4k | 7.9 MB | 5.4 MB | 2.5 MB | ~40 | ~40 | 2 | 2026-12-17 |
| public.db_health_snapshots | ~8.6k | 7.5 MB | 4.6 MB | 2.9 MB | ~860 | ~20 | ~41.2k | 2026-12-17 |
| public.api_latency_snapshots | ~11.5k | 3.9 MB | 1.6 MB | 2.3 MB | 0 | ~340 | ~38.4k | 2026-12-14 |
| public.notifications | ~5.8k | 3.5 MB | 2.3 MB | 1.2 MB | 0 | ~390 | ~20k | 2026-12-16 |
| public.mirror_suppliers | ~1.9k | 3.5 MB | 2.5 MB | 640.0 KB | 0 | ~40 | ~46.7k | 2026-12-20 |
| public.scrape_results | ~1.5k | 2.5 MB | 2.0 MB | 424.0 KB | 0 | ~30 | ~1.1k | 2026-12-17 |
| public.mirror_contacts | ~1.7k | 1.8 MB | 1.4 MB | 320.0 KB | 0 | 9 | ~33k | 2026-12-20 |
| public.dlq_health_snapshots | ~5.6k | 1.7 MB | 608.0 KB | 1.0 MB | 0 | ~2.2k | ~5.8k | 2026-12-17 |
| public.companies | ~90 | 1.1 MB | 264.0 KB | 800.0 KB | ~50 | ~4k | ~9.4k | 2026-12-20 |
| public.mirror_carriers | ~390 | 640.0 KB | 464.0 KB | 136.0 KB | 0 | ~40 | ~9.3k | 2026-12-20 |
| public.lusha_contacts | ~10 | 496.0 KB | 16.0 KB | 448.0 KB | ~40 | ~31.2k | ~72k |  |
| _v3_audit.main | ~5k | 424.0 KB | 256.0 KB | 128.0 KB | 0 | ~30 | 4 | 2026-07-24 |
| public.pg_net_health_snapshots | ~1.3k | 384.0 KB | 152.0 KB | 200.0 KB | 0 | 8 | ~30 | 2026-12-17 |
| public.automation_steps | ~500 | 344.0 KB | 192.0 KB | 112.0 KB | ~50 | ~1.1k | ~560 | 2026-12-19 |
| public.workflow_runs | ~80 | 328.0 KB | 136.0 KB | 152.0 KB | ~40 | ~130 | ~28.7k | 2026-12-19 |
| public.scrape_jobs | ~80 | 280.0 KB | 48.0 KB | 192.0 KB | ~50 | ~1.1k | ~2.1k | 2026-12-14 |
| public.workflow_run_events | ~320 | 280.0 KB | 72.0 KB | 176.0 KB | 0 | ~20 | ~720 |  |
| public.api_keys | 2 | 264.0 KB | 128.0 KB | 96.0 KB | ~20 | ~19.1k | ~26.7k | 2026-12-07 |
| public.scrape_queue | ~30 | 232.0 KB | 56.0 KB | 136.0 KB | ~40 | ~1.3k | ~1.1M | 2026-07-30 |
| public.api_rate_limits | ~170 | 224.0 KB | 32.0 KB | 160.0 KB | ~40 | ~30 | ~20k | 2026-12-20 |
| public.automation_execution_logs | 0 | 200.0 KB | 8.0 KB | 184.0 KB | ~10 | ~230 | ~20 |  |
| public.deals | 6 | 184.0 KB | 8.0 KB | 136.0 KB | ~10 | ~10.1k | ~120 | 2026-08-01 |
| public.vault_cookie_snapshots | ~400 | 176.0 KB | 56.0 KB | 88.0 KB | 0 | ~60 | ~120 |  |
| public.campaign_events | 0 | 168.0 KB | 8.0 KB | 152.0 KB | 5 | ~150 | ~50 |  |
| public.campaign_recipients | 0 | 168.0 KB | 8.0 KB | 152.0 KB | ~20 | ~830 | ~100 |  |
| public.stakeholders | 8 | 168.0 KB | 8.0 KB | 152.0 KB | ~20 | ~5.8k | ~180 |  |
| public.role_permissions | ~210 | 160.0 KB | 24.0 KB | 96.0 KB | 0 | ~20 | ~560 | 2026-12-06 |
| public.workflows | 4 | 152.0 KB | 16.0 KB | 104.0 KB | ~20 | ~1.4k | ~260 |  |
| public.intent_signals | ~10 | 144.0 KB | 16.0 KB | 96.0 KB | ~10 | ~70 | ~240 |  |
| public.lusha_search_sessions | 1 | 136.0 KB | 8.0 KB | 120.0 KB | ~30 | ~140 | ~50 |  |
| public.mirror_employees | ~20 | 128.0 KB | 40.0 KB | 48.0 KB | ~30 | 9 | ~630 | 2026-12-19 |
| public.web_scrape_queue | 0 | 128.0 KB | 8.0 KB | 112.0 KB | ~10 | ~323k | ~46.4k |  |
| public.client_error_reports | ~10 | 120.0 KB | 24.0 KB | 64.0 KB | 1 | ~20 | 0 |  |
| public.instagram_scrape_queue | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 4 | ~518.9k | ~92.9k |  |
| public.vault_cookie_alert_history | ~240 | 120.0 KB | 32.0 KB | 56.0 KB | 0 | ~70 | ~430 |  |
| public.webhook_deliveries | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~77.3k | ~102.9k | 2026-08-31 |
| public.campaigns | 3 | 104.0 KB | 8.0 KB | 88.0 KB | ~20 | ~26.7k | ~4.7k |  |
| public.company_score_history | ~170 | 104.0 KB | 24.0 KB | 48.0 KB | 0 | 5 | 0 |  |
| public.organization_members | 7 | 104.0 KB | 8.0 KB | 88.0 KB | ~40 | ~45.2k | ~3.5k |  |
| public.api_org_rate_limits | ~170 | 96.0 KB | 32.0 KB | 32.0 KB | ~60 | 9 | ~13.7k | 2026-12-19 |
| public.campaign_messages | 0 | 96.0 KB | 0 B | 88.0 KB | 0 | ~40 | ~5.2k |  |
| public.webhooks | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~30 | ~4.4k |  |
| public.email_sync_log | 0 | 88.0 KB | 0 B | 80.0 KB | 0 | ~140 | ~30 |  |
| public.places_api_usage | 1 | 88.0 KB | 8.0 KB | 48.0 KB | 3 | ~10 | ~90 | 2026-12-19 |
| public.qa_test_runs | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~20 | 4 |  |
| public.api_latency_alert_history | ~100 | 80.0 KB | 16.0 KB | 32.0 KB | ~10 | ~50 | ~1.2k |  |
| public.cnpj_enrich_queue | 9 | 80.0 KB | 8.0 KB | 64.0 KB | ~40 | ~5k | ~131k |  |
| public.dashboard_layouts | 1 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~30 | ~20 |  |
| public.deal_predictions | 6 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~30 | ~190 |  |
| public.deal_stages | ~10 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~1.6k | ~510 |  |
| public.email_suppressions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~20 | ~90 |  |
| public.lead_scores | 8 | 80.0 KB | 8.0 KB | 64.0 KB | ~20 | ~30 | ~260 |  |
| public.scheduled_reports | ~30 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~670 | ~60 |  |
| public.sla_autotune_runs | ~110 | 80.0 KB | 16.0 KB | 32.0 KB | 0 | ~20 | ~30 |  |
| public.auth_rate_limits | 0 | 72.0 KB | 0 B | 48.0 KB | 0 | ~110 | ~40 | 2026-12-19 |
| public.campaign_replies | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~20 | ~20 |  |
| public.apollo_search_cache | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~30 |  |
| public.changelog_entries | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~20 |  |
| public.circuit_breaker_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~20 | ~4.4k |  |
| public.company_lifecycle_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 7 | 0 |  |
| public.deal_activities | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~20 | ~500 |  |
| public.deal_lost_reasons | ~60 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~60 |  |
| public.dlq_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~10 | ~20 |  |
| public.email_templates | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~20 |  |
| public.idempotency_keys | 3 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~1k | 2 |  |
| public.ip_allowlist | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | ~10 | ~50 |  |
| public.oracle_rate_limits | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~10 | ~50 |  |
| public.pii_redaction_rules | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 7 | ~870 |  |
| public.scrape_worker_state | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~30 | ~276.2k | ~110 | 2026-12-20 |
| public.sla_snapshots | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~10 | 3 |  |
| public.web_scrape_dead_letter | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~4.7k | ~30 |  |
| public.email_accounts | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~41.2k | ~39.5k |  |
| public.satisfaction_responses | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~10 | ~10 |  |
| public.cnpj_enrich_cache | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~10 | 4 |  |
| public.deal_tasks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~2.7k | ~30 |  |
| public.feature_flags | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~1.1k | ~418.2k |  |
| public.job_exports | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~80 |  |
| public.lusha_dm_search_history | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~20 |  |
| public.next_best_actions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~10 | 9 |  |
| public.organizations | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~50 | ~2.1k | ~114.1k |  |
| public.partition_policies | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~160 | 4 |  |
| public.queue_sla_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 2 | 8 | 6 |  |
| public.retry_policy_advisories | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~20 |  |
| public.scrape_dead_letter | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~24k | ~20 |  |
| public.company_reviews | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~60 |  |
| public.enrichment_provider_runs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 7 | 0 |  |
| public.incidents | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 8 |  |
| public.ipc_config | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~1k | ~200 |  |
| public.message_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 4 | ~1.7k |  |
| public.partition_advisories | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 1 |  |
| public.push_subscriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 4 | 0 |  |
| public.qa_ingest_tokens | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 8 | 0 |  |
| public.reaper_alert_settings | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~1.4k | 2 |  |
| public.sales_goals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 7 |  |
| public.user_roles | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~30 | ~13.5k |  |
| public.web_scrape_results | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~20 |  |
| _mcp_audit_test.t1 | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~20 | 4 |  |
| public.account_deletion_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 6 | 0 |  |
| public.api_latency_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~3.4k | ~12.5k |  |
| public.apollo_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 8 | 9 | ~20 |  |
| public.audit_log_stream_deliveries | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.automation_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~110 |  |
| public.bi_embed_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.bulk_imports | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 7 | 8 |  |
| public.circuit_breakers | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~18.1k | ~35.4k |  |
| public.cnpj_enrich_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~10 | ~80 |  |
| public.cron_job_esperado | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | 3 | ~21.7k |  |
| public.data_subject_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 9 | 8 |  |
| public.dlq_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~1.7k | ~6k |  |
| public.health_checks | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~60 | 0 |  |
| public.instagram_scrape_results | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.lead_score_models | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | ~60 |  |
| public.lusha_credit_usage_log | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 7 |  |
| public.message_channels | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.mirror_origins | 2 | 32.0 KB | 8.0 KB | 16.0 KB | ~30 | ~4.1k | ~70 |  |
| public.oauth_sandbox_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~1k | 7 |  |
| public.org_retry_policies | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.org_scrape_rate_limits | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~10 | ~20 |  |
| public.organization_invites | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~20 |  |
| public.profiles | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~10 | ~20 | ~550 |  |
| public.queue_sla_defaults | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~30 | ~90 |  |
| public.scheduled_report_runs | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | 1 |  |
| public.sla_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~710 | 2 |  |
| public.teams | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.agent_chat_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 8 |  |
| public.audit_log_streams | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~1.2k | 0 |  |
| public.campaign_meetings | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 5 | 0 |  |
| public.campaign_warmup_state | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 8 | 8 |  |
| public.circuit_breaker_alert_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | 9 | ~8.2k |  |
| public.instagram_scrape_dead_letter | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~3.7k | ~20 |  |
| public.oauth_state_nonces | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.org_credit_budgets | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 5 | 6 |  |
| public.org_function_rate_limits | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 4 | 0 |  |
| public.org_integrations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 9 | ~30 |  |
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
| postgres | ~3.6k | ~33.8M | 9439.61 | `select archive_cron_http_results() as resultado -- source: POST /v1/projects/:ref/database/query -- user: scoped_pat:c3341510-cd5e-4153-86d1-814c0a1a1a73 -- date: 2026-11-25T12:43:45.069Z` |
| postgres | ~205.7k | ~5.3M | 25.94 | `SELECT public.reap_stuck_queue_tasks($1)` |
| postgres | ~41.1k | ~1.9M | 45.27 | `SELECT public.capture_db_health_snapshot()` |
| postgres | ~430 | ~1.7M | 3904.65 | `select public.verificar_crons_parados()` |
| postgres | ~760 | ~1.6M | 2085.46 | `WITH cp AS MATERIALIZED ( SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges WHERE grantee NOT IN ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,` |
| postgres | ~227.6k | ~1.4M | 6.10 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=concat($3,now(),$4)::jsonb)` |
| postgres | ~356.6k | ~1.1M | 2.99 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=$3::jsonb)` |
| postgres | ~770 | ~978.5k | 1277.45 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| postgres | ~164.6k | ~718.1k | 4.36 | `SELECT net.http_get(url:=$1,headers:=$2::jsonb)` |
| service_role | ~7.4k | ~618.6k | 84.02 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_limit", "_after", "_table_name", "_action" FROM json_to_record(pgrst_payload.json_data) AS ` |
| postgres | ~94.9k | ~583.2k | 6.15 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=jsonb_build_object($3,$4,$5,now()))` |
| service_role | ~7.3k | ~494.8k | 67.34 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_table_name", "_limit", "_offset", "_name", "_sector" FROM json_to_record(pgrst_payload.json` |
| postgres | ~54.2k | ~414.8k | 7.65 | `select net.http_post( url:=$1, headers:=($2::jsonb \|\| jsonb_build_object($3, (select decrypted_secret from vault.decrypted_secrets where name = $4), $5, $6 \|\| (select decrypted_secret from vault.decrypted_secrets where n` |
| postgres | ~48.9k | ~337.8k | 6.91 | `SELECT net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, (select decrypted_secret from vault.decrypted_secrets where name = $5), $6, $7 \|\| (select decrypted_secret from vault.decrypted_secrets where na` |
| service_role | ~205.6k | ~303k | 1.47 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_worker" FROM json_to_record(pgrst_payload.json_data) AS _("_worker" text) LIMIT $4) pgrst_body , LATERAL` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 14 |
| pgbouncer | idle | 1 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | active | 1 |
| supabase_admin | idle | 1 |
| supabase_admin |  | 1 |
