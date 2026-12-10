# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 376.9 MB |
| schema public | 92.7 MB |
| schema _v3_audit | 424.0 KB |
| schema _mcp_audit_test | 32.0 KB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.qa_reaper_runs | ~43.2k | 26.5 MB | 13.3 MB | 13.2 MB | ~7.2k | ~10 | ~950 | 2026-12-05 |
| public.audit_logs | ~12.2k | 18.7 MB | 13.1 MB | 4.2 MB | 0 | ~90 | ~10.5k | 2026-12-10 |
| public.cron_http_archive | ~79.9k | 14.2 MB | 8.5 MB | 5.6 MB | ~7k | ~20 | ~1M | 2026-12-10 |
| public.db_health_snapshots | ~8.6k | 7.5 MB | 4.6 MB | 2.9 MB | 0 | ~20 | ~38.4k | 2026-12-10 |
| public.api_request_logs | ~12.3k | 5.4 MB | 2.5 MB | 2.9 MB | 0 | ~8.3k | ~6.3k | 2026-12-07 |
| public.circuit_breaker_snapshots | ~40.5k | 5.4 MB | 3.6 MB | 1.8 MB | ~40 | ~20 | 2 | 2026-12-08 |
| public.api_latency_snapshots | ~7.7k | 2.5 MB | 1.0 MB | 1.4 MB | 0 | ~340 | ~28.3k | 2026-12-08 |
| public.notifications | ~2.1k | 1.4 MB | 888.0 KB | 472.0 KB | 0 | ~380 | ~8.2k | 2026-12-08 |
| public.companies | ~70 | 1.0 MB | 264.0 KB | 744.0 KB | 0 | ~3.7k | ~1.8k | 2026-12-10 |
| public.scrape_results | ~300 | 672.0 KB | 488.0 KB | 152.0 KB | 0 | ~20 | ~230 |  |
| public.dlq_health_snapshots | ~1.6k | 568.0 KB | 184.0 KB | 344.0 KB | 0 | ~2.2k | ~1.7k | 2026-12-09 |
| public.lusha_contacts | ~10 | 496.0 KB | 16.0 KB | 448.0 KB | ~40 | ~17.5k | ~31.1k |  |
| _v3_audit.main | ~5k | 424.0 KB | 256.0 KB | 128.0 KB | 0 | ~30 | 4 | 2026-07-24 |
| public.pg_net_health_snapshots | ~810 | 288.0 KB | 104.0 KB | 160.0 KB | 0 | 8 | ~30 |  |
| public.api_keys | 2 | 264.0 KB | 128.0 KB | 96.0 KB | ~20 | ~19.1k | ~10.1k | 2026-12-07 |
| public.scrape_jobs | 0 | 240.0 KB | 16.0 KB | 192.0 KB | ~30 | ~680 | ~530 |  |
| public.scrape_queue | ~30 | 232.0 KB | 56.0 KB | 136.0 KB | ~40 | ~1.1k | ~1.1M | 2026-07-30 |
| public.workflow_runs | ~20 | 224.0 KB | 40.0 KB | 144.0 KB | 0 | ~120 | ~520 | 2026-12-10 |
| public.automation_execution_logs | 0 | 200.0 KB | 8.0 KB | 184.0 KB | ~10 | ~210 | ~20 |  |
| public.deals | 6 | 184.0 KB | 8.0 KB | 136.0 KB | ~10 | ~4.1k | ~110 | 2026-08-01 |
| public.api_rate_limits | ~180 | 176.0 KB | 32.0 KB | 112.0 KB | ~60 | ~20 | ~12.7k | 2026-12-10 |
| public.automation_steps | ~90 | 168.0 KB | 48.0 KB | 80.0 KB | ~50 | ~410 | ~140 | 2026-12-09 |
| public.campaign_events | 0 | 168.0 KB | 8.0 KB | 152.0 KB | 5 | ~140 | ~50 |  |
| public.vault_cookie_snapshots | ~400 | 168.0 KB | 48.0 KB | 88.0 KB | 0 | ~60 | ~110 |  |
| public.campaign_recipients | 0 | 160.0 KB | 8.0 KB | 144.0 KB | ~20 | ~170 | ~100 |  |
| public.role_permissions | ~210 | 160.0 KB | 24.0 KB | 96.0 KB | 0 | ~20 | ~480 | 2026-12-06 |
| public.stakeholders | 8 | 160.0 KB | 8.0 KB | 144.0 KB | ~20 | ~3.7k | ~130 |  |
| public.workflows | 4 | 152.0 KB | 16.0 KB | 104.0 KB | ~20 | ~520 | ~260 |  |
| public.lusha_search_sessions | 1 | 136.0 KB | 8.0 KB | 120.0 KB | ~30 | ~140 | ~50 |  |
| public.web_scrape_queue | 0 | 128.0 KB | 8.0 KB | 112.0 KB | ~10 | ~295.3k | ~46.4k |  |
| public.instagram_scrape_queue | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 4 | ~464.1k | ~92.9k |  |
| public.webhook_deliveries | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~36.4k | ~48.4k | 2026-08-31 |
| public.intent_signals | ~10 | 112.0 KB | 8.0 KB | 96.0 KB | ~10 | ~40 | ~200 |  |
| public.workflow_run_events | ~50 | 112.0 KB | 16.0 KB | 64.0 KB | 0 | ~10 | ~160 |  |
| public.campaigns | 3 | 104.0 KB | 8.0 KB | 88.0 KB | ~20 | ~25.3k | ~4.7k |  |
| public.organization_members | 7 | 104.0 KB | 8.0 KB | 88.0 KB | ~40 | ~8.5k | ~3.4k |  |
| public.vault_cookie_alert_history | ~240 | 104.0 KB | 24.0 KB | 48.0 KB | 0 | ~70 | ~400 |  |
| public.webhooks | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~20 | ~1.3k |  |
| public.api_org_rate_limits | ~180 | 88.0 KB | 24.0 KB | 32.0 KB | ~50 | 9 | ~6.5k | 2026-12-08 |
| public.campaign_messages | 0 | 88.0 KB | 0 B | 80.0 KB | 0 | ~20 | ~2.4k |  |
| public.email_sync_log | 0 | 88.0 KB | 0 B | 80.0 KB | 0 | ~130 | ~30 |  |
| public.qa_test_runs | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~20 | 4 |  |
| public.api_latency_alert_history | ~40 | 80.0 KB | 16.0 KB | 32.0 KB | ~10 | ~50 | ~1.1k |  |
| public.dashboard_layouts | 1 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~20 | ~20 |  |
| public.deal_predictions | 6 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~20 | ~130 |  |
| public.email_suppressions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~20 | ~70 |  |
| public.lead_scores | 8 | 80.0 KB | 8.0 KB | 64.0 KB | ~20 | ~30 | ~180 |  |
| public.scheduled_reports | ~30 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~440 | ~60 |  |
| public.campaign_replies | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~20 | ~20 |  |
| public.cnpj_enrich_queue | 0 | 72.0 KB | 8.0 KB | 56.0 KB | ~20 | ~20 | ~108.1k |  |
| public.apollo_search_cache | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~30 |  |
| public.auth_rate_limits | 1 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~50 | ~20 |  |
| public.changelog_entries | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~20 |  |
| public.circuit_breaker_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~20 | ~1.7k |  |
| public.client_error_reports | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~20 | 0 |  |
| public.company_score_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 3 | 0 |  |
| public.deal_activities | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~20 | ~380 |  |
| public.deal_lost_reasons | ~60 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~60 |  |
| public.deal_stages | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 6 | ~30 | ~450 |  |
| public.dlq_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~10 | ~20 |  |
| public.email_templates | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 8 | ~20 |  |
| public.idempotency_keys | 3 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~370 | 2 |  |
| public.ip_allowlist | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | ~10 | ~50 |  |
| public.oracle_rate_limits | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~10 | ~40 |  |
| public.pii_redaction_rules | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | 7 | ~550 |  |
| public.scrape_worker_state | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~50 | ~257.9k | ~110 | 2026-12-10 |
| public.sla_snapshots | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~10 | 3 |  |
| public.web_scrape_dead_letter | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~2.4k | ~30 |  |
| public.email_accounts | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~38.4k | ~34.2k |  |
| public.places_api_usage | 0 | 56.0 KB | 8.0 KB | 48.0 KB | 4 | ~10 | ~40 |  |
| public.satisfaction_responses | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~10 | ~10 |  |
| public.cnpj_enrich_cache | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~10 | 4 |  |
| public.feature_flags | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~400 | ~388.6k |  |
| public.job_exports | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~60 |  |
| public.lusha_dm_search_history | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~10 |  |
| public.next_best_actions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~10 | 7 |  |
| public.organizations | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~50 | ~760 | ~46.4k |  |
| public.partition_policies | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~150 | 4 |  |
| public.queue_sla_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 2 | 8 | 6 |  |
| public.retry_policy_advisories | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~20 |  |
| public.scrape_dead_letter | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~22.6k | ~20 |  |
| public.sla_autotune_runs | ~50 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~20 | ~20 |  |
| public.company_reviews | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~60 |  |
| public.deal_tasks | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~30 |  |
| public.incidents | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 6 |  |
| public.ipc_config | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~380 | ~50 |  |
| public.mirror_suppliers | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 4 | 0 |  |
| public.partition_advisories | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 1 |  |
| public.qa_ingest_tokens | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 8 | 0 |  |
| public.reaper_alert_settings | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~940 | 2 |  |
| public.sales_goals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 7 |  |
| public.user_roles | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~30 | ~2.1k |  |
| public.web_scrape_results | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | ~20 |  |
| _mcp_audit_test.t1 | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~20 | 4 |  |
| public.account_deletion_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 5 | 0 |  |
| public.api_latency_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~1.5k | ~7.9k |  |
| public.apollo_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 8 | 9 | ~20 |  |
| public.automation_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~40 |  |
| public.bulk_imports | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 7 | 8 |  |
| public.circuit_breakers | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~11.6k | ~33k |  |
| public.cnpj_enrich_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~10 | ~50 |  |
| public.company_lifecycle_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.cron_job_esperado | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | 2 | ~9.6k |  |
| public.data_subject_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 8 | 8 |  |
| public.dlq_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~820 | ~3.2k |  |
| public.health_checks | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~40 | 0 |  |
| public.instagram_scrape_results | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.lusha_credit_usage_log | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 7 |  |
| public.mirror_carriers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.mirror_contacts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.mirror_employees | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.mirror_origins | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | 2 | ~20 |  |
| public.oauth_sandbox_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~370 | 7 |  |
| public.org_retry_policies | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.org_scrape_rate_limits | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~10 | ~20 |  |
| public.organization_invites | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~20 |  |
| public.profiles | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~10 | ~460 |  |
| public.queue_sla_defaults | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~30 | ~80 |  |
| public.scheduled_report_runs | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 9 | 1 |  |
| public.sla_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~480 | 2 |  |
| public.agent_chat_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 8 |  |
| public.campaign_meetings | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.campaign_warmup_state | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | 8 | 8 |  |
| public.circuit_breaker_alert_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | 9 | ~5.5k |  |
| public.instagram_scrape_dead_letter | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~1.4k | ~20 |  |
| public.oauth_state_nonces | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.org_credit_budgets | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 4 | 6 |  |
| public.org_function_rate_limits | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 4 | 0 |  |
| public.org_integrations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 9 | 8 |  |
| public.org_proxies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~20 |  |
| public.org_violation_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | ~20 |  |
| public.reaper_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.robots_cache | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.satisfaction_surveys | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 7 | 7 |  |
| public.sla_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 9 | 0 |  |
| public.warmup_profiles | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 7 | 7 |  |
| public.org_violation_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~10 | ~20 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_companies_location_trgm | public.companies | 128.0 KB |
| idx_companies_name_trgm | public.companies | 88.0 KB |
| idx_notifications_unread | public.notifications | 128.0 KB |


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
| postgres | ~2.2k | ~32.4M | 14617.57 | `select archive_cron_http_results() as resultado -- source: POST /v1/projects/:ref/database/query -- user: scoped_pat:c3341510-cd5e-4153-86d1-814c0a1a1a73 -- date: 2026-11-25T12:43:45.069Z` |
| postgres | ~192.1k | ~4.6M | 23.88 | `SELECT public.reap_stuck_queue_tasks($1)` |
| postgres | ~38.4k | ~1.6M | 42.94 | `SELECT public.capture_db_health_snapshot()` |
| postgres | ~227.6k | ~1.4M | 6.10 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=concat($3,now(),$4)::jsonb)` |
| postgres | ~200 | ~1.1M | 5330.39 | `select public.verificar_crons_parados()` |
| postgres | ~356.6k | ~1.1M | 2.99 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=$3::jsonb)` |
| postgres | ~164.6k | ~718.1k | 4.36 | `SELECT net.http_get(url:=$1,headers:=$2::jsonb)` |
| postgres | ~94.9k | ~583.2k | 6.15 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=jsonb_build_object($3,$4,$5,now()))` |
| service_role | ~4.6k | ~513.2k | 110.65 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_limit", "_after", "_table_name", "_action" FROM json_to_record(pgrst_payload.json_data) AS ` |
| service_role | ~4.6k | ~381k | 82.41 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_table_name", "_limit", "_offset", "_name", "_sector" FROM json_to_record(pgrst_payload.json` |
| service_role | ~191.9k | ~277.1k | 1.44 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_worker" FROM json_to_record(pgrst_payload.json_data) AS _("_worker" text) LIMIT $4) pgrst_body , LATERAL` |
| postgres | ~32.9k | ~268.2k | 8.15 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=jsonb_build_object($3,now()))` |
| postgres | ~36.2k | ~257.9k | 7.12 | `select net.http_post( url:=$1, headers:=($2::jsonb \|\| jsonb_build_object($3, (select decrypted_secret from vault.decrypted_secrets where name = $4), $5, $6 \|\| (select decrypted_secret from vault.decrypted_secrets where n` |
| postgres | ~12.8k | ~249k | 19.45 | `SELECT public.capture_api_latency_snapshots($1)` |
| postgres | 9 | ~243.4k | 27049.31 | `select $1\|\|public.archive_cron_http_results()` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 9 |
| pgbouncer | idle | 1 |
| postgres | active | 2 |
| supabase_admin | idle | 2 |
| supabase_admin |  | 1 |
