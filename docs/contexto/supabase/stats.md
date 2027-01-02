# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 1.1 GB |
| schema public | 743.1 MB |
| schema _v3_audit | 424.0 KB |
| schema _mcp_audit_test | 32.0 KB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.audit_logs | ~192.8k | 401.8 MB | 328.9 MB | 37.5 MB | 3 | ~1.3k | ~23.8k | 2027-01-02 |
| public.public_api_event_stream | ~176.5k | 216.3 MB | 190.3 MB | 19.0 MB | 2 | 6 | ~196.5k | 2026-12-31 |
| public.qa_reaper_runs | ~54.7k | 26.5 MB | 13.3 MB | 13.2 MB | 0 | ~20 | ~2.1k | 2027-01-01 |
| public.api_request_logs | ~47.2k | 23.4 MB | 12.0 MB | 11.3 MB | 0 | ~8.3k | ~10.7k | 2026-12-27 |
| public.cron_http_archive | ~94.1k | 16.4 MB | 10.0 MB | 6.4 MB | ~9.4k | ~30 | ~2.8M | 2027-01-01 |
| public.circuit_breaker_snapshots | ~84k | 10.8 MB | 7.2 MB | 3.6 MB | 0 | ~50 | 3 | 2026-12-31 |
| public.db_health_snapshots | ~10.1k | 7.5 MB | 4.6 MB | 2.9 MB | ~290 | ~30 | ~45k | 2026-12-24 |
| public.api_latency_snapshots | ~18.3k | 5.8 MB | 2.4 MB | 3.4 MB | 0 | ~340 | ~52.2k | 2026-12-31 |
| public.notifications | ~8.8k | 5.1 MB | 3.4 MB | 1.7 MB | 0 | ~400 | ~28.8k | 2026-12-22 |
| public.scrape_results | ~3.5k | 4.2 MB | 3.5 MB | 720.0 KB | 0 | ~30 | ~2.6k | 2026-12-28 |
| public.mirror_suppliers | ~1.9k | 3.5 MB | 2.5 MB | 640.0 KB | 0 | ~100 | ~145.8k | 2027-01-02 |
| public.dlq_health_snapshots | ~11k | 3.3 MB | 1.2 MB | 2.1 MB | 0 | ~2.2k | ~14.8k | 2026-12-27 |
| public.cron_http_pedidos | ~23.1k | 2.3 MB | 1.7 MB | 536.0 KB | 0 | ~400 | ~86.6k | 2027-01-02 |
| public.mirror_contacts | ~1.9k | 1.9 MB | 1.5 MB | 352.0 KB | 0 | ~20 | ~99.1k | 2027-01-02 |
| public.companies | ~180 | 1.8 MB | 624.0 KB | 1.1 MB | 0 | ~4.2k | ~20.3k | 2027-01-02 |
| public.automation_steps | ~1.1k | 656.0 KB | 416.0 KB | 200.0 KB | ~220 | ~1.2k | ~1.2k | 2026-12-28 |
| public.mirror_carriers | ~390 | 640.0 KB | 464.0 KB | 136.0 KB | 0 | ~90 | ~29.1k | 2027-01-02 |
| public.lusha_contacts | ~10 | 512.0 KB | 16.0 KB | 464.0 KB | ~40 | ~50.1k | ~128.8k |  |
| public.pg_net_health_snapshots | ~1.8k | 480.0 KB | 216.0 KB | 232.0 KB | 0 | ~20 | ~30 | 2026-12-17 |
| public.workflow_runs | ~180 | 456.0 KB | 264.0 KB | 152.0 KB | ~80 | ~140 | ~88k | 2026-12-31 |
| public.workflow_run_events | ~700 | 432.0 KB | 136.0 KB | 264.0 KB | 0 | ~20 | ~1.5k |  |
| _v3_audit.main | ~5k | 424.0 KB | 256.0 KB | 128.0 KB | 0 | ~30 | 4 | 2026-07-24 |
| public.scrape_jobs | ~170 | 352.0 KB | 96.0 KB | 216.0 KB | ~70 | ~1.1k | ~35.4k | 2026-12-23 |
| public.scrape_queue | ~30 | 232.0 KB | 56.0 KB | 136.0 KB | ~40 | ~1.7k | ~1.2M | 2026-07-30 |
| public.circuit_breaker_alert_history | ~390 | 208.0 KB | 48.0 KB | 128.0 KB | 1 | ~30 | ~8.2k |  |
| public.automation_execution_logs | 0 | 200.0 KB | 8.0 KB | 184.0 KB | ~10 | ~300 | ~20 |  |
| public.company_score_history | ~400 | 200.0 KB | 56.0 KB | 112.0 KB | 0 | ~20 | ~30 |  |
| public.arquivo_de_linhas | ~360 | 192.0 KB | 128.0 KB | 32.0 KB | 0 | 5 | 0 |  |
| public.deals | 6 | 192.0 KB | 8.0 KB | 144.0 KB | ~20 | ~17.7k | ~140 | 2026-08-01 |
| public.role_permissions | ~220 | 184.0 KB | 24.0 KB | 120.0 KB | 0 | ~30 | ~3.5k | 2026-12-25 |
| public.vault_cookie_snapshots | ~490 | 176.0 KB | 56.0 KB | 88.0 KB | 0 | ~80 | ~130 |  |
| public.campaign_events | 0 | 168.0 KB | 8.0 KB | 152.0 KB | 5 | ~180 | ~50 |  |
| public.campaign_recipients | 0 | 168.0 KB | 8.0 KB | 152.0 KB | ~20 | ~1.7k | ~100 |  |
| public.stakeholders | 8 | 168.0 KB | 8.0 KB | 152.0 KB | ~40 | ~8.7k | ~210 |  |
| public.api_keys | 2 | 160.0 KB | 24.0 KB | 96.0 KB | ~20 | ~19.7k | ~53.7k | 2027-01-02 |
| public.api_rate_limits | ~180 | 152.0 KB | 32.0 KB | 88.0 KB | ~60 | ~60 | ~30k | 2027-01-02 |
| public.workflows | 4 | 152.0 KB | 16.0 KB | 104.0 KB | ~20 | ~2.7k | ~340 |  |
| public.intent_signals | ~10 | 144.0 KB | 16.0 KB | 96.0 KB | ~10 | ~90 | ~360 |  |
| public.client_error_reports | ~50 | 136.0 KB | 40.0 KB | 64.0 KB | 1 | ~50 | ~40 |  |
| public.lusha_search_sessions | 1 | 136.0 KB | 8.0 KB | 120.0 KB | ~30 | ~190 | ~50 |  |
| public.organization_members | 2 | 136.0 KB | 8.0 KB | 88.0 KB | 0 | ~70.7k | ~3.6k | 2026-12-25 |
| public.organizations_deleted_audit | 0 | 136.0 KB | 8.0 KB | 32.0 KB | 4 | ~10 | 4 |  |
| public.vault_cookie_alert_history | ~240 | 136.0 KB | 32.0 KB | 72.0 KB | 0 | ~80 | ~470 |  |
| public.mirror_employees | ~20 | 128.0 KB | 40.0 KB | 48.0 KB | 6 | ~30 | ~1.5k | 2026-12-31 |
| public.web_scrape_queue | 0 | 128.0 KB | 8.0 KB | 112.0 KB | ~10 | ~376.8k | ~46.4k |  |
| public.instagram_scrape_queue | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 4 | ~594.9k | ~92.9k |  |
| public.webhook_deliveries | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~131.7k | ~178.5k | 2026-08-31 |
| public.cnpj_enrich_queue | ~20 | 112.0 KB | 8.0 KB | 64.0 KB | ~10 | ~54.1k | ~195.3k | 2026-12-28 |
| public.campaigns | 3 | 104.0 KB | 8.0 KB | 88.0 KB | ~20 | ~28.7k | ~4.7k |  |
| public.scheduled_report_runs | ~110 | 104.0 KB | 32.0 KB | 40.0 KB | 0 | ~720 | ~4.6k |  |
| public.api_org_rate_limits | ~40 | 96.0 KB | 32.0 KB | 32.0 KB | 0 | ~20 | ~19.4k | 2027-01-02 |
| public.campaign_messages | 0 | 96.0 KB | 0 B | 88.0 KB | 0 | ~50 | ~9k |  |
| public.login_attempts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~20 | ~47.3k |  |
| public.organizations | 1 | 96.0 KB | 8.0 KB | 48.0 KB | ~30 | ~72.7k | ~145.8k | 2026-12-24 |
| public.webhooks | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~50 | ~9.1k |  |
| public.api_latency_alert_history | ~100 | 88.0 KB | 24.0 KB | 32.0 KB | ~10 | ~60 | ~1.3k |  |
| public.email_sync_log | 0 | 88.0 KB | 0 B | 80.0 KB | 0 | ~170 | ~30 |  |
| public.qa_test_runs | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~30 | 5 |  |
| public.auth_rate_limits | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~30 | ~290 | ~90 | 2026-12-24 |
| public.dashboard_layouts | 1 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~80 | ~20 |  |
| public.deal_predictions | 6 | 80.0 KB | 8.0 KB | 64.0 KB | 6 | ~80 | ~280 |  |
| public.deal_stages | ~10 | 80.0 KB | 8.0 KB | 64.0 KB | ~20 | ~3.5k | ~510 |  |
| public.email_suppressions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~40 | ~120 |  |
| public.lead_scores | 8 | 80.0 KB | 8.0 KB | 64.0 KB | 8 | ~90 | ~360 |  |
| public.scheduled_reports | ~30 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~1.2k | ~60 |  |
| public.sla_autotune_runs | ~110 | 80.0 KB | 16.0 KB | 32.0 KB | 0 | ~30 | ~40 |  |
| public.campaign_replies | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~30 | ~40 |  |
| public.places_api_usage | 2 | 72.0 KB | 8.0 KB | 32.0 KB | 6 | ~60 | ~160 | 2027-01-02 |
| public.apollo_search_cache | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~30 | ~30 |  |
| public.changelog_entries | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~30 | ~30 |  |
| public.cnpj_enrich_rate_state | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~10 | ~40 | ~100 | 2026-12-27 |
| public.company_lifecycle_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~20 | ~30 |  |
| public.deal_activities | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~40 | ~680 |  |
| public.deal_lost_reasons | ~60 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~80 | ~60 |  |
| public.deal_tasks | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~6.5k | ~60 |  |
| public.dlq_alert_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~20 | ~50 |  |
| public.email_templates | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~30 | ~50 |  |
| public.feature_flags | 7 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~19.4k | ~441.1k |  |
| public.idempotency_keys | 3 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~1.1k | 2 |  |
| public.ip_allowlist | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | ~20 | ~70 |  |
| public.mirror_origins | 2 | 64.0 KB | 8.0 KB | 16.0 KB | ~30 | ~4.5k | ~70 | 2026-12-29 |
| public.oracle_rate_limits | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~80 |  |
| public.pii_redaction_rules | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~20 | ~900 |  |
| public.scrape_worker_state | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~10 | ~301.6k | ~110 | 2027-01-02 |
| public.sla_snapshots | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~20 | 3 |  |
| public.web_scrape_dead_letter | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~7k | ~1.1k |  |
| public.email_accounts | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~45.4k | ~48.1k |  |
| public.job_exports | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~130 |  |
| public.message_logs | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~20 | ~5.5k |  |
| public.cnpj_enrich_cache | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~20 | 4 |  |
| public.consent_records | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~30 | ~30 |  |
| public.deal_task_calendar_links | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~10 | 0 |  |
| public.lusha_dm_search_history | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~30 | ~50 |  |
| public.next_best_actions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~50 |  |
| public.org_function_rate_limits | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~20 | 2 |  |
| public.partition_policies | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~180 | 4 |  |
| public.plans | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~10 | 6 |  |
| public.queue_sla_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 2 | ~20 | 6 |  |
| public.retry_policy_advisories | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~30 | ~60 |  |
| public.satisfaction_responses | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~50 |  |
| public.scrape_dead_letter | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~25.9k | ~40 |  |
| public.campaign_meetings | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~30 |  |
| public.company_reviews | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~100 |  |
| public.enrichment_provider_runs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~20 |  |
| public.incidents | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~60 | ~10 |  |
| public.ipc_config | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~1.1k | ~440 |  |
| public.message_channels | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~20 |  |
| public.organization_invites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~50 |  |
| public.partition_advisories | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 1 |  |
| public.push_subscriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~20 |  |
| public.qa_ingest_tokens | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 7 |  |
| public.reaper_alert_settings | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~2k | 2 |  |
| public.sales_goals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~40 |  |
| public.user_roles | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~40 | ~18.9k |  |
| public.web_scrape_results | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~50 |  |
| _mcp_audit_test.t1 | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~20 | 4 |  |
| public.account_deletion_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~10 |  |
| public.api_latency_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~4.5k | ~18.8k |  |
| public.apollo_rate_state | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 8 | ~20 | ~20 |  |
| public.audit_log_stream_deliveries | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~20 |  |
| public.automation_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | ~250 |  |
| public.bi_embed_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | 0 |  |
| public.bulk_imports | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~40 |  |
| public.circuit_breakers | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~25.8k | ~38.7k |  |
| public.cron_job_esperado | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~160 | ~31k |  |
| public.data_subject_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~40 |  |
| public.dlq_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~3k | ~9.8k |  |
| public.health_checks | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~90 | 0 |  |
| public.instagram_scrape_results | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | ~50 |  |
| public.lead_score_models | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~180 |  |
| public.lusha_credit_usage_log | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | ~20 |  |
| public.oauth_sandbox_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~1.1k | ~20 |  |
| public.oauth_state_nonces | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | 7 |  |
| public.org_retry_policies | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | ~50 |  |
| public.org_scrape_rate_limits | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~20 | ~50 |  |
| public.profiles | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~30 | ~30 | ~700 |  |
| public.queue_sla_defaults | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~40 | ~100 |  |
| public.sla_alert_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~1k | 2 |  |
| public.teams | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | 0 |  |
| public.agent_chat_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | ~20 |  |
| public.audit_log_streams | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~5k | ~20 |  |
| public.campaign_warmup_state | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~40 |  |
| public.circuit_breaker_alert_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~20 | ~12k |  |
| public.indicadores_360_chaves | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 6 | 0 |  |
| public.instagram_scrape_dead_letter | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~5.9k | ~1.1k |  |
| public.org_credit_budgets | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~20 |  |
| public.org_integrations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~120 |  |
| public.org_proxies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~50 |  |
| public.org_violation_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~50 |  |
| public.reaper_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.robots_cache | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.satisfaction_surveys | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~40 |  |
| public.sla_alert_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.team_members | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~10 | ~20 |  |
| public.warmup_profiles | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~40 |  |
| public.arquivo_de_comandos | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | 2 | 0 |  |
| public.enrichment_provider_pricing | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | ~20 |  |
| public.org_violation_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~20 | ~50 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_companies_location_trgm | public.companies | 288.0 KB |
| idx_companies_name_trgm | public.companies | 136.0 KB |
| idx_mirror_suppliers_cnpj | public.mirror_suppliers | 136.0 KB |
| idx_public_api_event_stream_org_seq | public.public_api_event_stream | 6.9 MB |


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
| postgres | ~5.5k | ~37.3M | 6817.72 | `select archive_cron_http_results() as resultado -- source: POST /v1/projects/:ref/database/query -- user: scoped_pat:c3341510-cd5e-4153-86d1-814c0a1a1a73 -- date: 2026-11-25T12:43:45.069Z` |
| postgres | ~224.6k | ~6.6M | 29.44 | `SELECT public.reap_stuck_queue_tasks($1)` |
| postgres | ~1.6k | ~3.4M | 2117.07 | `WITH cp AS MATERIALIZED ( SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges WHERE grantee NOT IN ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,` |
| postgres | ~1.6k | ~2.5M | 1545.72 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| postgres | ~740 | ~2.3M | 3052.46 | `select public.verificar_crons_parados()` |
| postgres | ~44.9k | ~2.2M | 48.34 | `SELECT public.capture_db_health_snapshot()` |
| postgres | ~227.6k | ~1.4M | 6.10 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=concat($3,now(),$4)::jsonb)` |
| postgres | ~356.6k | ~1.1M | 2.99 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=$3::jsonb)` |
| service_role | ~11.1k | ~785.4k | 70.51 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_limit", "_after", "_table_name", "_action" FROM json_to_record(pgrst_payload.json_data) AS ` |
| postgres | ~164.6k | ~718.1k | 4.36 | `SELECT net.http_get(url:=$1,headers:=$2::jsonb)` |
| service_role | ~11.1k | ~673.7k | 60.57 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_key_hash", "_table_name", "_limit", "_offset", "_name", "_sector" FROM json_to_record(pgrst_payload.json` |
| postgres | ~94.9k | ~583.2k | 6.15 | `SELECT net.http_post(url:=$1,headers:=$2::jsonb,body:=jsonb_build_object($3,$4,$5,now()))` |
| postgres | ~68.1k | ~537.9k | 7.90 | `select net.http_post( url:=$1, headers:=($2::jsonb \|\| jsonb_build_object($3, (select decrypted_secret from vault.decrypted_secrets where name = $4), $5, $6 \|\| (select decrypted_secret from vault.decrypted_secrets where n` |
| postgres | ~59.9k | ~490.2k | 8.19 | `select net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, (select decrypted_secret from vault.decrypted_secrets where name = $5), $6, $7 \|\| (select decrypted_secret from vault.decrypted_secrets where na` |
| postgres | ~61.7k | ~435.9k | 7.06 | `SELECT net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, (select decrypted_secret from vault.decrypted_secrets where name = $5), $6, $7 \|\| (select decrypted_secret from vault.decrypted_secrets where na` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 5 |
| pgbouncer | idle | 1 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | idle | 2 |
| supabase_admin |  | 1 |
