# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 339.8 MB |
| schema public | 74.0 MB |
| schema _v3_audit | 424.0 KB |
| schema _mcp_audit_test | 32.0 KB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.qa_reaper_runs | ~43.2k | 26.5 MB | 13.3 MB | 13.2 MB | ~8.6k | ~10 | ~670 | 2026-11-28 |
| public.cron_http_archive | ~73.1k | 12.5 MB | 7.6 MB | 4.8 MB | ~5.9k | ~20 | ~604.8k | 2026-12-04 |
| public.audit_logs | ~7.2k | 10.0 MB | 7.4 MB | 2.5 MB | ~20 | ~60 | ~7.2k | 2026-12-04 |
| public.db_health_snapshots | ~8.6k | 7.4 MB | 4.6 MB | 2.8 MB | ~120 | ~20 | ~36.8k | 2026-12-03 |
| public.circuit_breaker_snapshots | ~30.2k | 3.7 MB | 2.5 MB | 1.1 MB | ~40 | ~20 | 2 | 2026-12-04 |
| public.api_request_logs | ~8.2k | 3.6 MB | 1.7 MB | 1.9 MB | 0 | ~8.3k | ~5.2k | 2026-12-03 |
| public.api_latency_snapshots | ~5k | 1.6 MB | 664.0 KB | 976.0 KB | 0 | ~340 | ~22.2k | 2026-12-04 |
| public.lusha_contacts | ~10 | 456.0 KB | 8.0 KB | 440.0 KB | ~20 | ~7.7k | ~7.6k |  |
| public.companies | 5 | 432.0 KB | 16.0 KB | 376.0 KB | ~20 | ~2.7k | ~460 | 2026-08-01 |
| _v3_audit.main | ~5k | 424.0 KB | 256.0 KB | 128.0 KB | 0 | ~30 | 4 | 2026-07-24 |
| public.scrape_queue | ~30 | 232.0 KB | 56.0 KB | 136.0 KB | ~40 | ~920 | ~1M | 2026-07-30 |
| public.pg_net_health_snapshots | ~580 | 224.0 KB | 72.0 KB | 128.0 KB | 0 | 7 | ~20 |  |
| public.notifications | ~110 | 216.0 KB | 96.0 KB | 80.0 KB | 6 | ~370 | ~1.8k | 2026-11-24 |
| public.scrape_jobs | 0 | 208.0 KB | 8.0 KB | 192.0 KB | ~20 | ~210 | ~530 |  |
| public.automation_execution_logs | 0 | 200.0 KB | 8.0 KB | 184.0 KB | ~10 | ~180 | ~20 |  |
| public.deals | 6 | 176.0 KB | 8.0 KB | 128.0 KB | ~10 | ~2.7k | ~110 | 2026-08-01 |
| public.api_rate_limits | ~250 | 168.0 KB | 32.0 KB | 104.0 KB | ~70 | ~10 | ~8.2k | 2026-12-04 |
| public.campaign_events | 0 | 168.0 KB | 8.0 KB | 152.0 KB | 5 | ~110 | ~50 |  |
| public.campaign_recipients | 0 | 160.0 KB | 8.0 KB | 144.0 KB | ~20 | ~30 | ~100 |  |
| public.stakeholders | 8 | 160.0 KB | 8.0 KB | 144.0 KB | ~20 | ~2.5k | ~130 |  |
| public.vault_cookie_snapshots | ~400 | 160.0 KB | 48.0 KB | 80.0 KB | 0 | ~60 | ~100 |  |
| public.workflow_runs | 0 | 144.0 KB | 0 B | 120.0 KB | 0 | ~40 | ~70 | 2026-08-31 |
| public.api_keys | 2 | 136.0 KB | 16.0 KB | 88.0 KB | ~10 | ~18.8k | ~290 |  |
| public.lusha_search_sessions | 1 | 136.0 KB | 8.0 KB | 120.0 KB | 0 | ~70 | ~50 |  |
| public.role_permissions | ~210 | 128.0 KB | 24.0 KB | 72.0 KB | 4 | ~10 | ~230 |  |
| public.web_scrape_queue | 0 | 128.0 KB | 8.0 KB | 112.0 KB | ~10 | ~278.3k | ~46.4k |  |
| public.instagram_scrape_queue | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 4 | ~430.6k | ~92.9k |  |
| public.webhook_deliveries | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~11.3k | ~15.1k | 2026-08-31 |
| public.workflows | 4 | 120.0 KB | 8.0 KB | 104.0 KB | ~10 | ~290 | ~260 |  |
| public.intent_signals | ~10 | 112.0 KB | 8.0 KB | 96.0 KB | ~10 | ~30 | ~200 |  |
| public.campaigns | 3 | 104.0 KB | 8.0 KB | 88.0 KB | ~20 | ~24.4k | ~4.7k |  |
| public.organization_members | 7 | 104.0 KB | 8.0 KB | 88.0 KB | ~30 | ~5.6k | ~3.4k |  |
| public.campaign_messages | 0 | 88.0 KB | 0 B | 80.0 KB | 0 | ~20 | ~770 |  |
| public.email_sync_log | 0 | 88.0 KB | 0 B | 80.0 KB | 0 | ~110 | ~30 |  |
| public.qa_test_runs | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~10 | 4 |  |
| public.vault_cookie_alert_history | ~240 | 88.0 KB | 24.0 KB | 32.0 KB | 0 | ~70 | ~380 |  |
| public.dashboard_layouts | 1 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~10 | ~20 |  |
| public.deal_predictions | 6 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~10 | ~90 |  |
| public.dlq_health_snapshots | 0 | 80.0 KB | 8.0 KB | 48.0 KB | 6 | ~2.2k | ~20 | 2026-08-31 |
| public.email_suppressions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~20 | ~60 |  |
| public.lead_scores | 8 | 80.0 KB | 8.0 KB | 64.0 KB | ~20 | ~20 | ~130 |  |
| public.scheduled_reports | ~30 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~280 | ~60 |  |
| public.webhooks | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 7 | ~20 | ~580 |  |
| public.api_org_rate_limits | ~60 | 72.0 KB | 8.0 KB | 32.0 KB | 7 | 2 | ~2k | 2026-12-03 |
| public.campaign_replies | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~20 | ~20 |  |
| public.cnpj_enrich_queue | 0 | 72.0 KB | 8.0 KB | 56.0 KB | ~20 | ~20 | ~95.6k |  |
| public.apollo_search_cache | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~30 |  |
| public.auth_rate_limits | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 6 | ~20 | ~10 |  |
| public.changelog_entries | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~10 | ~10 |  |
| public.circuit_breaker_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 8 | ~40 |  |
| public.deal_activities | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~10 | ~300 |  |
| public.deal_lost_reasons | ~60 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 8 | ~60 |  |
| public.deal_stages | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 6 | ~20 | ~320 |  |
| public.dlq_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~10 | ~20 |  |
| public.idempotency_keys | 3 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~120 | 2 |  |
| public.ip_allowlist | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | 7 | ~30 |  |
| public.oracle_rate_limits | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | 8 | ~30 |  |
| public.pii_redaction_rules | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 5 | ~540 |  |
| public.scrape_results | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~20 | ~60 |  |
| public.scrape_worker_state | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~20 | ~246.6k | ~110 | 2026-12-05 |
| public.sla_snapshots | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | 9 | 3 |  |
| public.web_scrape_dead_letter | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~1.3k | ~20 |  |
| public.email_accounts | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~36.8k | ~32.5k |  |
| public.places_api_usage | 0 | 56.0 KB | 8.0 KB | 48.0 KB | 4 | 8 | ~30 |  |
| public.satisfaction_responses | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | 8 | 4 |  |
| public.api_latency_alert_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~10 | ~40 | ~50 |  |
| public.automation_steps | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~130 | ~40 |  |
| public.cnpj_enrich_cache | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | 9 | 4 |  |
| public.feature_flags | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~140 | ~370.5k |  |
| public.job_exports | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~40 |  |
| public.lusha_dm_search_history | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~10 | 6 |  |
| public.next_best_actions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | 7 | 0 |  |
| public.organizations | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~30 | ~120 | ~19k |  |
| public.partition_policies | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~140 | 4 |  |
| public.queue_sla_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 2 | 7 | 6 |  |
| public.retry_policy_advisories | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~10 |  |
| public.scrape_dead_letter | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~21.7k | ~20 |  |
| public.sla_autotune_runs | ~50 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~10 | ~20 |  |
| public.company_reviews | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~60 |  |
| public.deal_tasks | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | ~20 |  |
| public.incidents | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 6 | 6 |  |
| public.ipc_config | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~120 | ~10 |  |
| public.partition_advisories | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 1 |  |
| public.qa_ingest_tokens | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 6 | 0 |  |
| public.reaper_alert_settings | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~660 | 2 |  |
| public.sales_goals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 6 | 0 |  |
| public.user_roles | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~20 | ~400 |  |
| public.web_scrape_results | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | ~20 |  |
| public.workflow_run_events | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 6 | 0 |  |
| _mcp_audit_test.t1 | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~20 | 4 |  |
| public.account_deletion_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.api_latency_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~550 | ~5.2k |  |
| public.apollo_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 8 | 8 | ~20 |  |
| public.automation_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~20 |  |
| public.bulk_imports | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 5 | 1 |  |
| public.circuit_breakers | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~7.9k | ~31.6k |  |
| public.client_error_reports | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.cnpj_enrich_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~10 | ~50 |  |
| public.cron_job_esperado | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | 1 | ~3k |  |
| public.data_subject_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 5 | 1 |  |
| public.email_templates | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 5 | 0 |  |
| public.health_checks | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~20 | 0 |  |
| public.instagram_scrape_results | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~10 |  |
| public.lusha_credit_usage_log | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | 1 |  |
| public.oauth_sandbox_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~120 | 1 |  |
| public.org_retry_policies | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~10 |  |
| public.org_scrape_rate_limits | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | 9 | ~10 |  |
| public.organization_invites | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 9 | ~10 |  |
| public.profiles | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | 7 | ~440 |  |
| public.queue_sla_defaults | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~30 | ~70 |  |
| public.scheduled_report_runs | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 5 | 1 |  |
| public.sla_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~340 | 2 |  |
| public.agent_chat_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 2 |  |
| public.campaign_warmup_state | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 6 | 0 |  |
| public.circuit_breaker_alert_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | 8 | ~3.8k |  |
| public.instagram_scrape_dead_letter | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~260 | ~10 |  |
| public.oauth_state_nonces | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 2 | 0 |  |
| public.org_credit_budgets | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 2 | 0 |  |
| public.org_function_rate_limits | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 2 | 0 |  |
| public.org_integrations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 4 | 0 |  |
| public.org_proxies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~10 |  |
| public.org_violation_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 9 | ~10 |  |
| public.reaper_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 8 | 0 |  |
| public.robots_cache | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 7 | 0 |  |
| public.satisfaction_surveys | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 4 | 0 |  |
| public.sla_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 8 | 0 |  |
| public.warmup_profiles | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 5 | 0 |  |
| public.dlq_alert_settings | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~260 | ~2.1k |  |
| public.org_violation_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | 9 | ~10 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_api_request_logs_api_key | public.api_request_logs | 600.0 KB |
| idx_api_request_logs_org | public.api_request_logs | 600.0 KB |


## Storage

_nenhum_


## Auth (agregados)

| métrica | valor |
|---|---|
| usuários (~) | ~10 |
| confirmados (~) | 9 |
| criados últimos 30d (~) | 1 |

| provider | usuários (~) |
|---|---|
| email | 9 |
| google | 1 |


## Consultas mais custosas (pg_stat_statements, desde o último reset)
| role | chamadas (~) | total ms (~) | média ms | query |
|---|---|---|---|---|
| postgres | ~1.4k | ~31.8M | 22954.62 | `select archive_cron_http_results() as resultado -- source: POST /v1/projects/:ref/database/query -- user: scoped_pat:c3341510-cd5e-4153-86d1-814c0a1a1a73 -- date: 2026-11-25T12:43:45.069Z` |
| postgres | ~183.7k | ~4.2M | 22.70 | `SELECT public.reap_stuck_queue_tasks($1)` |
| postgres | ~36.7k | ~1.5M | 41.88 | `SELECT public.capture_db_health_snapshot()` |
| postgres | ~227.6k | ~1.4M | 6.10 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=concat($3,now(),$4)::jsonb)` |
| postgres | ~356.6k | ~1.1M | 2.99 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=$3::jsonb)` |
| postgres | ~164.6k | ~718.1k | 4.36 | `SELECT net.http_get(url:=$1,headers:=$2::jsonb)` |
| postgres | ~94.9k | ~583.2k | 6.15 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=jsonb_build_object($3,$4,$5,now()))` |
| postgres | ~60 | ~295.8k | 4695.54 | `select public.verificar_crons_parados()` |
| postgres | ~32.9k | ~268.2k | 8.15 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=jsonb_build_object($3,now()))` |
| service_role | ~183.6k | ~261.9k | 1.43 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_worker" FROM json_to_record(pgrst_payload.json_data) AS _("_worker" text) LIMIT $4) pgrst_body , LATERAL` |
| postgres | 9 | ~243.4k | 27049.31 | `select $1\|\|public.archive_cron_http_results()` |
| postgres | ~12.2k | ~219.4k | 17.91 | `SELECT public.capture_api_latency_snapshots($1)` |
| service_role | ~91.8k | ~202.5k | 2.21 | `WITH pgrst_source AS (SELECT "pgrst_call".* FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_limit" FROM json_to_record(pgrst_payload.json_data) AS _("_limit" integer) LIMIT $4) pgrst_body , LATERAL "public` |
| postgres | ~16k | ~173.5k | 10.82 | `SELECT public.capture_dlq_health_snapshots()` |
| postgres | ~25.3k | ~168.6k | 6.68 | `select net.http_post( url:=$1, headers:=($2::jsonb \|\| jsonb_build_object($3, (select decrypted_secret from vault.decrypted_secrets where name = $4), $5, $6 \|\| (select decrypted_secret from vault.decrypted_secrets where n` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 8 |
| pgbouncer | idle | 2 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | idle | 2 |
| supabase_admin |  | 1 |
| supabase_storage_admin | idle | 1 |
