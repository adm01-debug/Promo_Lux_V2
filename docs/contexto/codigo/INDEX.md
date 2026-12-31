# Contexto do projeto para agentes de IA

GERADO AUTOMATICAMENTE por scripts/ai-context/gerar.mjs — não editar à mão; será sobrescrito.
Publicado em `docs/contexto/codigo/` na branch `contexto` (gerada, nunca abra PR dela) a cada push em `main` e a cada 10 minutos pelo workflow `contexto.yml`; índice único das três fontes em `docs/contexto/00-INDEX.md`. Gere local com `node scripts/ai-context/gerar.mjs`. Commit-base: `93bc498b72276b33740b78a788438907de7b6781` (2026-12-31T09:56:48-03:00).

## Como usar (leia antes de planejar ou executar qualquer tarefa)
1. **Tela/rota/menu** → `rotas.json` (url/vista/menu → arquivo → hooks → tabelas → edges; `rotas_http_backend` para APIs) e `modulos.json` (módulo inteiro + dependências entre módulos).
2. **Hook/serviço/lógica** → `hooks.json`, `logica.json` (quem usa, o que toca, se tem teste).
3. **Edge function / serverless** → `edge-functions.json` (verify_jwt, tabelas, env, quem chama, órfãs).
4. **Banco** → `banco.json` (colunas, RLS, policies, índices, FKs, triggers, cron jobs, buckets, drift migration×types, uso no código) — visão do código; para o banco vivo use o MCP.
5. **Antes de criar arquivo** → `convencoes.json` (onde ficam as coisas, nomenclatura, alias), `componentes.json` (nomes duplicados, órfãos), `grafo.json` (hubs, ciclos de import) e `grafo-graphify.json` (grafo por AST: comunidades, símbolos mais chamados, comunidade de cada arquivo).
6. **CI/scripts/deploy/env/integrações/permissões/flags** → `ferramentas.json` e `scripts.json`.
7. **Antes de abrir PR** → `testes.json` (o que tem e não tem teste, onde os testes ficam), `baseline.json` (alertas, TODOs, hotspots, últimos commits).
Os JSONs são grandes: filtre com `grep`/`jq` pelo caminho/arquivo/tabela da sua tarefa; não carregue tudo.

## Stack
- linguagens: TypeScript (1385), SQL (588), Markdown (171), JSON (42), JavaScript (40), Shell (36), YAML (20), Python (7)
- linguagem_principal: TypeScript
- framework: React
- backend_http: n/d
- bundler: Vite
- roteador: react-router
- banco: Supabase
- testes: vitest, playwright
- ui: tailwind, radix/shadcn
- estado: react-query
- gerenciador_pacotes: npm
- node: >=22.19.0
- python: n/d
- deploy: vercel
- monorepo: n/d
- pastas_fonte: src

## Números
| item | qtd |
|---|---|
| arquivos_total | 2324 |
| arquivos_codigo | 1431 |
| linhas_codigo | 227148 |
| rotas | 17 |
| rotas_http_backend | 0 |
| vistas_por_id | 24 |
| itens_menu | 32 |
| modulos | 23 |
| componentes | 335 |
| hooks | 135 |
| edge_functions | 79 |
| tabelas | 155 |
| migrations | 538 |
| cron_jobs | 63 |
| testes | 524 |
| workflows | 17 |
| scripts | 106 |
| docs_md | 171 |

## Onde ficam as coisas
- telas: src/components (24), src/pages (15)
- componentes: src/components (314), src/pages (15), src/contexts (3)
- hooks: src/hooks (125), src/components (6), src/contexts (3)
- servicos_logica: src/lib (104), src/contexts (3), src/integrations (3)
- testes: co-localizado (__tests__) (458), co-localizado (*.test) (29), e2e/ (19)
- edge_functions: supabase/functions
- migrations: supabase/migrations
- scripts: scripts/sql (24), scripts/ci (8), scripts/inventario (5)
- docs: docs (32), (raiz) (6)
- nomenclatura: {"componentes":"PascalCase (90%)","hooks":"use + PascalCase","servicos":"camelCase (76%)","edge_functions":"kebab-case (96%)","tabelas":"snake_case (91%)"}
- instruções para agentes no repo: AGENTS.md, CLAUDE.md

## Módulos (menu → domínio)
| módulo | itens de menu | telas/rotas | arquivos | hooks locais | edges | tabelas |
|---|---|---|---|---|---|---|
| components/lux | 27 | 24 | 320 | 216 | 44 | 120 |
| components/ui | 0 | 0 | 32 | 1 | 0 | 0 |
| contexts | 0 | 0 | 6 | 15 | 0 | 4 |
| hooks | 0 | 0 | 125 | 219 | 40 | 110 |
| lib | 0 | 0 | 78 | 158 | 39 | 90 |
| lib/mcp | 0 | 0 | 7 | 0 | 0 | 3 |
| lib/resilience | 0 | 0 | 5 | 0 | 0 | 0 |
| pages | 5 | 15 | 15 | 224 | 47 | 121 |

## Rotas (url → arquivo)
- `/` [tela] → src/pages/Index.tsx (protegida)
- `/.lovable/oauth/consent` [tela] → src/pages/OAuthConsent.tsx (protegida)
- `/*` [tela] → src/pages/NotFound.tsx
- `/admin/companies` [tela] → src/pages/AdminCompanies.tsx (protegida)
- `/admin/plataforma` [tela] → src/pages/AdminPlatform.tsx (protegida)
- `/ajuda` [tela] → src/pages/HelpCenter.tsx
- `/embed/bi` [tela] → src/pages/EmbedBI.tsx
- `/espelho` [redirect] → **ARQUIVO NÃO RESOLVIDO**
- `/invite/:token` [tela] → src/pages/AcceptInvite.tsx
- `/login` [tela] → src/pages/Login.tsx
- `/lusha` [redirect] → **ARQUIVO NÃO RESOLVIDO**
- `/monitoring` [tela] → src/pages/Monitoring.tsx (protegida)
- `/privacidade` [tela] → src/pages/PrivacyPolicy.tsx
- `/reset-password` [tela] → src/pages/ResetPassword.tsx
- `/settings/cnpj` [tela] → src/pages/CnpjSettingsPage.tsx (protegida)
- `/status` [tela] → src/pages/StatusPage.tsx
- `/survey/:token` [tela] → src/pages/SurveyResponse.tsx

## Rotas HTTP de backend
- (nenhum)

## Vistas por id (menu/ViewRouter → arquivo)
- `ai-agent` → src/components/lux/AIAgentView.tsx
- `analytics` → src/components/lux/AnalyticsView.tsx
- `automations` → src/components/lux/automations/AutomationsRealtimeView.tsx
- `campaigns` → src/components/lux/CampaignsView.tsx
- `companies` → src/components/lux/CompaniesView.tsx
- `dashboard` → src/components/lux/DashboardView.tsx
- `deals` → src/components/lux/DealsView.tsx
- `espelho` → src/components/lux/EspelhoView.tsx
- `gmaps` → src/components/lux/GmapsScraperView.tsx
- `icp` → src/components/lux/ICPConfigView.tsx
- `integrations` → src/components/lux/IntegrationsView.tsx
- `intent` → src/components/lux/IntentSignalsView.tsx
- `lusha` → src/components/lux/LushaIntelligenceView.tsx
- `map` → src/components/lux/CompaniesMapView.tsx
- `monitoring` → src/components/lux/monitoring/MonitoringView.tsx
- `org-violations` → src/components/lux/OrgViolationsView.tsx
- `organizations` → src/components/lux/OrganizationsView.tsx
- `recycle-bin` → src/components/lux/RecycleBinView.tsx
- `rls-discovery` → src/components/lux/settings/RLSDiscoveryView.tsx
- `scrape-results` → src/components/lux/ScrapeResultsView.tsx
- `settings` → src/components/lux/SettingsView.tsx
- `stakeholders` → src/components/lux/StakeholderFinderView.tsx
- `suppressions` → src/components/lux/EmailSuppressionsView.tsx
- `workflows` → src/components/lux/WorkflowsView.tsx

## Edge functions
- `admin-list-companies` (verify_jwt=false) — tabelas: companies, organization_members, organizations; chamada por 0 arquivo(s) do front
- `ai-agent` — tabelas: companies, ipc_config, organization_members, scrape_jobs, workflows; chamada por 1 arquivo(s) do front
- `audit-stream-runner` (verify_jwt=false) — tabelas: audit_log_streams; chamada por 1 arquivo(s) do front, por SQL/cron
- `auth-rate-limit` — tabelas: -; chamada por 1 arquivo(s) do front
- `bi-embed` (verify_jwt=false) — tabelas: -; chamada por 1 arquivo(s) do front
- `calendar-sync` (verify_jwt=false) — tabelas: deal_task_calendar_links, deal_tasks, email_accounts; chamada por 0 arquivo(s) do front, por SQL/cron
- `campaign-dispatch` (verify_jwt=false) — tabelas: campaign_messages, campaign_recipients, campaigns, companies, consentimento_atual, email_accounts, email_suppressions, organization_invites, organizations, stakeholders; chamada por 2 arquivo(s) do front, por SQL/cron
- `campaign-enqueue-recipients` (verify_jwt=false) — tabelas: campaign_recipients, campaigns, companies, email_suppressions, stakeholders; chamada por 1 arquivo(s) do front
- `circuit-breaker-alerts` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front, por SQL/cron
- `cnpj-enrich` — tabelas: cnpj_enrich_cache, cnpj_enrich_queue; chamada por 1 arquivo(s) do front, por SQL/cron
- `cnpj-enrich-worker` — tabelas: cnpj_enrich_cache, cnpj_enrich_queue; chamada por 0 arquivo(s) do front, por SQL/cron
- `cnpj-settings-status` — tabelas: cnpj_enrich_cache, cnpj_enrich_queue, cnpj_enrich_rate_state; chamada por 1 arquivo(s) do front
- `conversation-intel` — tabelas: companies, deal_activities, deals, organization_members; chamada por 1 arquivo(s) do front
- `deliverability-check` — tabelas: -; chamada por 1 arquivo(s) do front
- `dlq-alerts` (verify_jwt=false) — tabelas: dlq_alert_history, dlq_alert_settings, dlq_health_snapshots, notifications, organization_members; chamada por 0 arquivo(s) do front, por SQL/cron
- `email-oauth-callback` (verify_jwt=false) — tabelas: email_accounts, oauth_state_nonces; chamada por 1 arquivo(s) do front
- `email-oauth-connect` — tabelas: oauth_state_nonces; chamada por 2 arquivo(s) do front
- `email-oauth-disconnect` — tabelas: audit_logs, email_accounts; chamada por 1 arquivo(s) do front
- `email-poll-replies` (verify_jwt=false) — tabelas: email_accounts, email_sync_log, organization_members; chamada por 1 arquivo(s) do front, por SQL/cron
- `email-unsubscribe` (verify_jwt=false) — tabelas: campaign_recipients, email_suppressions; chamada por 0 arquivo(s) do front
- `email-verify` — tabelas: lusha_contacts; chamada por 1 arquivo(s) do front
- `email-writer-bulk` — tabelas: campaign_recipients, campaigns, companies, email_templates, organization_members; chamada por 2 arquivo(s) do front
- `error-report` — tabelas: client_error_reports, organization_members; chamada por 1 arquivo(s) do front
- `export-scrape-job` — tabelas: job_exports, scrape_jobs, scrape_results; chamada por 1 arquivo(s) do front
- `extension-ingest` (verify_jwt=false) — tabelas: -; chamada por 1 arquivo(s) do front
- `gmaps-proxy` (verify_jwt=false) — tabelas: companies, idempotency_keys, notifications, org_proxies, scrape_jobs, scrape_results; chamada por 1 arquivo(s) do front, por SQL/cron
- `health` — tabelas: health_checks, organizations; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `hubspot-sync` (verify_jwt=false) — tabelas: companies, deals, org_integrations, organization_members, stakeholders; chamada por 1 arquivo(s) do front
- `instagram-connection-status` — tabelas: -; chamada por 1 arquivo(s) do front
- `instagram-dlq-replay` — tabelas: organization_members; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `instagram-enqueue` — tabelas: instagram_scrape_queue, organization_members; chamada por 2 arquivo(s) do front
- `instagram-worker` — tabelas: instagram_scrape_dead_letter, instagram_scrape_queue, instagram_scrape_results; chamada por 0 arquivo(s) do front, por SQL/cron
- `instagram-worker-health` — tabelas: instagram_scrape_dead_letter, instagram_scrape_queue, organization_members; chamada por 1 arquivo(s) do front
- `lead-score-ai` — tabelas: companies, deals, intent_signals, lead_scores, organization_members, stakeholders; chamada por 1 arquivo(s) do front
- `lusha-cookie-health` — tabelas: -; chamada por 1 arquivo(s) do front
- `lusha-decision-makers` — tabelas: lusha_contacts, organization_members; chamada por 1 arquivo(s) do front
- `lusha-reveal` — tabelas: -; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `lusha-search` — tabelas: audit_logs, lusha_contacts, lusha_search_sessions, notifications, organization_members; chamada por 2 arquivo(s) do front
- `mcp` (verify_jwt=false) — tabelas: companies, lusha_contacts, scrape_jobs; chamada por 0 arquivo(s) do front
- `mcp-query` — tabelas: audit_logs; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `message-send` (verify_jwt=false) — tabelas: message_logs, profiles; chamada por 1 arquivo(s) do front, por SQL/cron
- `news-signals-collect` — tabelas: companies, intent_signals, organization_members; chamada por 1 arquivo(s) do front, por SQL/cron
- `oracle-cookies-preflight` — tabelas: automation_execution_logs; chamada por 1 arquivo(s) do front
- `oracle-enrich-contact` — tabelas: enrichment_provider_pricing, enrichment_provider_runs, lusha_contacts; chamada por 1 arquivo(s) do front
- `oracle-pull-crm` — tabelas: deal_stages, lusha_contacts; chamada por 1 arquivo(s) do front
- `oracle-push-crm` — tabelas: lusha_contacts, stakeholders; chamada por 1 arquivo(s) do front
- `oracle-search-decisors` — tabelas: companies, lusha_contacts, lusha_search_sessions; chamada por 1 arquivo(s) do front
- `org-violation-alerts` — tabelas: notifications, org_violation_alerts, organization_members, webhook_deliveries, webhooks; chamada por 1 arquivo(s) do front, por SQL/cron
- `pg-net-watchdog` (verify_jwt=false) — tabelas: notifications, pg_net_health_snapshots, user_roles; chamada por 0 arquivo(s) do front, por SQL/cron
- `pipedrive-sync` (verify_jwt=false) — tabelas: companies, org_integrations, organization_members; chamada por 0 arquivo(s) do front
- `profile-avatar` — tabelas: profiles; chamada por 1 arquivo(s) do front
- `prune-job-exports` (verify_jwt=false) — tabelas: job_exports; chamada por 0 arquivo(s) do front, por SQL/cron
- `public-api` (verify_jwt=false) — tabelas: api_keys, api_request_logs, idempotency_keys; chamada por 3 arquivo(s) do front, por SQL/cron
- `purge-soft-deleted` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front, por SQL/cron
- `push-send` (verify_jwt=false) — tabelas: organization_members, push_subscriptions; chamada por 1 arquivo(s) do front
- `qa-ingest-run` (verify_jwt=false) — tabelas: qa_ingest_tokens, qa_test_runs, user_roles; chamada por 1 arquivo(s) do front
- `reaper-alerts` (verify_jwt=false) — tabelas: notifications, qa_reaper_runs, reaper_alert_history, reaper_alert_settings, user_roles; chamada por 0 arquivo(s) do front, por SQL/cron
- `retry-policy-tuner` (verify_jwt=false) — tabelas: automation_execution_logs, retry_policy_advisories, web_scrape_queue; chamada por 0 arquivo(s) do front, por SQL/cron
- `rls-tests` — tabelas: audit_logs, companies, deal_stages, deals, org_members, organization_members, organizations, profiles, user_roles, workflows; chamada por 1 arquivo(s) do front
- `salesforce-sync` (verify_jwt=false) — tabelas: companies, org_integrations, organization_members; chamada por 0 arquivo(s) do front
- `scim` (verify_jwt=false) — tabelas: organization_members; chamada por 1 arquivo(s) do front
- `scrape-queue-worker` (verify_jwt=false) — tabelas: feature_flags, scrape_jobs; chamada por 0 arquivo(s) do front, por SQL/cron
- `send-scheduled-reports` (verify_jwt=false) — tabelas: campaign_events, companies, deals, scheduled_report_runs, scheduled_reports; chamada por 1 arquivo(s) do front, por SQL/cron
- `sla-alerts` (verify_jwt=false) — tabelas: notifications, sla_alert_history, sla_alert_settings, user_roles; chamada por 0 arquivo(s) do front, por SQL/cron
- `sla-auto-tune` (verify_jwt=false) — tabelas: notifications, organization_members, sla_autotune_runs, user_roles; chamada por 0 arquivo(s) do front, por SQL/cron
- `sync-espelho` (verify_jwt=false) — tabelas: mirror_carriers, mirror_origins, mirror_suppliers, user_roles; chamada por 0 arquivo(s) do front, por SQL/cron
- `system-recovery-status` — tabelas: -; chamada por 1 arquivo(s) do front
- `technographics-detect` — tabelas: companies, intent_signals, organization_members; chamada por 1 arquivo(s) do front
- `track-click` (verify_jwt=false) — tabelas: campaign_events; chamada por 0 arquivo(s) do front
- `track-open` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front
- `vault-cookie-health` (verify_jwt=false) — tabelas: organization_members; chamada por 1 arquivo(s) do front, por SQL/cron
- `web-dlq-replay` — tabelas: organization_members; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `web-scrape-discover` (verify_jwt=false) — tabelas: organization_members, web_scrape_queue; chamada por 0 arquivo(s) do front
- `web-scrape-enqueue` — tabelas: organization_members, web_scrape_queue; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `web-scrape-extract` — tabelas: feature_flags, web_scrape_queue, web_scrape_results; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `web-scrape-status` — tabelas: web_scrape_queue, web_scrape_results; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `web-scrape-worker` (verify_jwt=false) — tabelas: automation_execution_logs, feature_flags, robots_cache, web_scrape_results; chamada por 0 arquivo(s) do front, por SQL/cron
- `webhook-dispatcher` — tabelas: webhook_deliveries, webhooks; chamada por 1 arquivo(s) do front, por SQL/cron
- `workflow-engine` — tabelas: audit_logs, automation_alerts, automation_steps, campaign_recipients, campaigns, companies, company_score_history, email_accounts, ipc_config, notifications, organization_members, scrape_jobs, scrape_results, webhook_deliveries, webhooks, workflow_run_events, workflow_runs, workflows; chamada por 1 arquivo(s) do front, por SQL/cron

## Cron jobs (pg_cron / vercel)
- `account-deletion-due-daily` 40 4 * * * (20261217190000_eliminacao_de_conta_executa_no_vencimento_a157.sql)
- `audit-stream-runner-5min` */5 * * * * → edge audit-stream-runner (20261214231000_audit_stream_cron.sql)
- `calendar-sync-30min` */30 * * * * → edge calendar-sync (20261223041000_cron_calendario_bidirecional.sql)
- `campaign-dispatch-10min` */10 * * * * → edge campaign-dispatch (20261207213000_agenda_das_automacoes.sql)
- `campaign-dispatch-every-10min` */10 * * * * → edge campaign-dispatch (20261121190000_version_crons_with_vault_key.sql)
- `capture-api-latency-15min` */15 * * * * (20261124010000_cron_snapshot_org_guard.sql)
- `capture-db-health` */5 * * * * (20260712183806_e5a47f1b-5acb-4925-8862-6b201a553e15.sql)
- `capture-dlq-health-hourly` 0 * * * * (20261124010000_cron_snapshot_org_guard.sql)
- `circuit-breaker-alerts-every-5min` */5 * * * * → edge circuit-breaker-alerts (20261207213000_agenda_das_automacoes.sql)
- `cnpj-enrich-worker-every-2min` */2 * * * * → edge cnpj-enrich-worker (20261207213000_agenda_das_automacoes.sql)
- `conciliar-tentativas-login` * * * * * (20261223190000_registro_de_tentativas_de_login.sql)
- `crm-sync-6h` 40 */6 * * * (20261213190000_cron_sync_crm_diario.sql)
- `cron-http-archive-10min` */10 * * * * (20261125123000_cron_http_archive_7dias.sql)
- `crons-parados-horario` 7 * * * * (20261130100000_alerta_cron_parado.sql)
- `daily-campaign-logs-retention` 30 3 * * * (20260721225949_e0ca6ffa-efa2-4bd0-a116-c6425eb821cd.sql)
- `daily-health-checks-retention` 45 3 * * * (20261125233000_prune_health_checks.sql)
- `daily-log-retention` 15 3 * * * (20260721225851_96d1133c-350c-4bd1-be9c-96de97456af1.sql)
- `daily-rate-limit-retention` 33 3 * * * (20261207120000_retencao_das_janelas_de_limite.sql)
- `dlq-alerts-15min` */15 * * * * → edge dlq-alerts (20261207213000_agenda_das_automacoes.sql)
- `email-poll-replies-5min` */5 * * * * → edge email-poll-replies (20261207213000_agenda_das_automacoes.sql)
- `evaluate-api-latency-15min` 5,20,35,50 * * * * → edge instagram-worker (20261124125500_cron_evaluate_api_latency_15min.sql)
- `evaluate-partition-policies-daily` 17 3 * * * → edge instagram-worker (20260712184705_499e82f4-33c4-443a-82b6-21735caafc4b.sql)
- `instagram-worker-1min` * * * * * → edge instagram-worker (20261207213000_agenda_das_automacoes.sql)
- `job-exports-retencao-diaria` 20 4 * * * → edge prune-job-exports (20261207213000_agenda_das_automacoes.sql)
- `latency-alerts-15min` */15 * * * * → edge latency-alerts (20261121190000_version_crons_with_vault_key.sql)
- `message-dispatch-5min` */5 * * * * → edge message-send (20261214210000_mensageria_multicanal_g9.sql)
- `news-signals-collect-daily` 20 6 * * * → edge news-signals-collect (20261214182000_news_signals_d5.sql)
- `notificar-tarefas-5min` */5 * * * * (20261210201000_lembretes_de_tarefa_servidor.sql)
- `org-violation-alerts-5min` 4-59/5 * * * * → edge org-violation-alerts (20261207213000_agenda_das_automacoes.sql)
- `pg-net-snapshots-prune-weekly` 0 3 * * 0 (20260722123959_e7c39e43-b1a2-4861-a445-6343f477981a.sql)
- `pg-net-watchdog-30m` */30 * * * * → edge pg-net-watchdog (20261207213000_agenda_das_automacoes.sql)
- `process-scrape-queue` * * * * * → edge scrape-queue-worker (20261207213000_agenda_das_automacoes.sql)
- `prune-api-latency-snapshots-daily` 29 3 * * * (20261124010000_cron_snapshot_org_guard.sql)
- `prune-circuit-breaker-snapshots-daily` 12 3 * * * (20261203150100_retencao_snapshots_saude_e_circuit_breaker.sql)
- `prune-cron-job-run-details-daily` 41 3 * * * (20261121210000_retencao_cron_runs_e_qa_reaper.sql)
- `prune-db-health-snapshots-daily` 10 3 * * * (20261203150100_retencao_snapshots_saude_e_circuit_breaker.sql)
- `prune-dlq-health-snapshots-daily` 23 3 * * * (20261124010000_cron_snapshot_org_guard.sql)
- `prune-qa-reaper-runs-daily` 47 3 * * * → edge public-api (20261121210000_retencao_cron_runs_e_qa_reaper.sql)
- `prune-scheduled-report-runs-monthly` 53 3 1 * * → edge send-scheduled-reports (20261121230000_scheduled_reports_bulk_imports_role_permissions.sql)
- `public-api-smoke-15min` 2,17,32,47 * * * * → edge public-api (20261124190000_public_api_smoke_cron.sql)
- `public-api-warmup-15min` 1,16,31,46 * * * * → edge public-api (20261124210000_public_api_warmup_cron.sql)
- `purge-dead-letter-daily` 17 3 * * * (20261124010000_cron_snapshot_org_guard.sql)
- `purge-soft-deleted-daily` 0 3 * * * → edge purge-soft-deleted (20261207213000_agenda_das_automacoes.sql)
- `reap-stuck-campaign-messages` */5 * * * * (20261126270000_campaign_messages_reserva_envio.sql)
- `reap-stuck-queue-tasks` * * * * * (20260723134028_4f3b5c29-1e04-4d63-95d1-2bb0f069e917.sql)
- `reaper-alerts-30min` */30 * * * * → edge reaper-alerts (20261207213000_agenda_das_automacoes.sql)
- `reenfileirar-enriquecimento-diario` 32 4 * * * (20261210120000_refresh_automatico_enriquecimento.sql)
- `refresh-scores-daily` 23 5 * * * (20261121193000_lead_scores_dashboard_layouts_deal_predictions_changelog.sql)
- `retry-policy-tuner-daily` 0 3 * * * → edge retry-policy-tuner (20261207213000_agenda_das_automacoes.sql)
- `round18-capture-dlq-snapshots-10m` */10 * * * * → edge send-scheduled-reports (20261124010000_cron_snapshot_org_guard.sql)
- `round18-dlq-alerts-15m` */15 * * * * → edge dlq-alerts (20261121190000_version_crons_with_vault_key.sql)
- `round19-web-scrape-regression-1h` 7 * * * * → edge send-scheduled-reports (20261124010000_cron_snapshot_org_guard.sql)
- `send-scheduled-reports-hourly` 7 * * * * → edge send-scheduled-reports (20261207213000_agenda_das_automacoes.sql)
- `sla-alerts-hourly` 7 * * * * → edge sla-alerts (20261207213000_agenda_das_automacoes.sql)
- `sla-auto-tune-daily` 20 4 * * * → edge sla-auto-tune (20261207213000_agenda_das_automacoes.sql)
- `sla-snapshot-daily` 0 3 * * * → edge sync-espelho (20261124010000_cron_snapshot_org_guard.sql)
- `sync-espelho-6h` 17 */6 * * * → edge sync-espelho (20261207270000_cron_sync_espelho.sql)
- `sync-gmaps-jobs` * * * * * → edge gmaps-proxy (20261121190000_version_crons_with_vault_key.sql)
- `vault-cookie-health-daily` 0 9 * * * → edge vault-cookie-health (20261207213000_agenda_das_automacoes.sql)
- `web-scrape-worker-30s` 30 seconds → edge web-scrape-worker (20261207213000_agenda_das_automacoes.sql)
- `webhook-dispatcher-1min` * * * * * → edge webhook-dispatcher (20261207213000_agenda_das_automacoes.sql)
- `workflow-engine-1min` * * * * * → edge workflow-engine (20261214120000_e5_espera_real_entre_passos.sql)
- `workflow-engine-scheduled-30min` 13,43 * * * * → edge workflow-engine (20261206010000_cron_workflow_agendado.sql)

## Integrações externas
- SDKs: Supabase, react-query, zod
- hosts mais citados: promo-lux-v2.vercel.app, linkedin.com, instagram.com, www.linkedin.com, exemplo.com, graph.microsoft.com, oauth2.googleapis.com, gmaps.atomicabr.com.br, login.microsoftonline.com, www.acme.com.br, x.com, br.linkedin.com, exemplo.test, projeto.supabase.co, supabase.atomicabr.com.br
- webhooks recebidos: admin-list-companies, audit-stream-runner, bi-embed, calendar-sync, campaign-dispatch, campaign-enqueue-recipients, circuit-breaker-alerts, dlq-alerts, email-oauth-callback, email-poll-replies, email-unsubscribe, extension-ingest, gmaps-proxy, hubspot-sync, mcp, message-send, pg-net-watchdog, pipedrive-sync, prune-job-exports, public-api, purge-soft-deleted, push-send, qa-ingest-run, reaper-alerts, retry-policy-tuner, salesforce-sync, scim, scrape-queue-worker, send-scheduled-reports, sla-alerts, sla-auto-tune, sync-espelho, track-click, track-open, vault-cookie-health, web-scrape-discover, web-scrape-worker
- env de integração (só nomes): APIFY_API_KEY, APIFY_TOKEN, APOLLO_API_KEY, BRIGHTDATA_API_TOKEN, CNPJA_API_KEY, DP_SECRET_KEY, GMAPS_OMKAR_API_KEY, GOOGLE_MAPS_API_KEY, GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, HIKER_API_KEY, LOVABLE_API_KEY, LUSHA_API_KEY, MCP_SECRET, MS_OAUTH_CLIENT_ID, MS_OAUTH_CLIENT_SECRET, QA_INGEST_TOKEN, SINGU_SECRET_KEY, TRACKING_SIGNING_SECRET, VITE_GOOGLE_LOGIN_ENABLED

## Permissões / papéis
- papéis no código: admin (34), alert (18), status (18), button (12), user (7), viewer (7), dialog (5), manager (5), sdr (5), system (5), group (4), main (3), presentation (3), CEO (2), CTO (2), img (2), menu (2), owner (2), progressbar (2), CFO (1), Compradora (1), Compras (1), Diretora (1), agent (1), alertdialog (1), authenticated (1), combobox (1), link (1), log (1), member (1), navigation (1), note (1), region (1), separator (1)
- enums de papel: app_role: admin|sdr|viewer|manager
- guards: nenhum · rotas protegidas: 6 · públicas: /*, /ajuda, /embed/bi, /invite/:token, /login, /privacidade, /reset-password, /status, /survey/:token
- feature flags: FEATURE_LABEL, oracle_v2

## Alertas (baseline.json → alertas)
- rotas_sem_arquivo: 0
- componentes_ambiguos: 0
- menu_sem_destino: 0
- edges_orfas: 8 — ex.: health, instagram-dlq-replay, lusha-reveal
- edges_chamadas_sem_pasta: 0
- tabelas_sem_rls: 0
- tabelas_usadas_sem_definicao: 1 — ex.: org_members
- tabelas_com_drift_migration_vs_types: 3 — ex.: audit_logs, idempotency_keys, mirror_origins
- rpcs_sem_definicao: 2 — ex.: create_dsar_request, export_subject_data
- componentes_orfaos: 2 — ex.: src/components/lux/lusha/CardNovaBusca.tsx, src/components/lux/lusha/historico/HistoricoDeBuscasCard.tsx
- componentes_com_nome_duplicado: 2 — ex.: StatusBadge, Toaster
- scripts_orfaos: 4 — ex.: scripts/sql/check-api-publica-lixeira.sql, scripts/sql/check-aviso-rotina.sql, scripts/sql/check-empresa-obrigatoria.sql
- env_usadas_nao_declaradas: 13 — ex.: DEV, PATH, PROD
- ciclos_de_import: 9
- possiveis_segredos_no_codigo: 2 — ex.: supabase/functions/_shared/__tests__/lusha-client.test.ts:34, supabase/functions/_shared/__tests__/lusha-client.test.ts:37

## Grafo de código (graphify)
- 14044 nós · 30706 arestas · 1263 comunidades · grafo do commit `93bc498b`
- comunidades maiores: vitest (179), @tanstack/react-query (178), corsPara (169), lucide-react (156), framer-motion (148), IntentSignalsView.tsx (142), oracle-search-decisors/index.ts (137), cn (124), use-toast.ts (119), client.ts (113), card.tsx (99), @testing-library/react (94)
- símbolos mais chamados: cn() (src/lib/utils.ts), useActiveOrganization() (src/contexts/active-org-context.ts), useAuth() (src/contexts/auth-context.ts), traduzirErroTecnico() (src/lib/mensagensDeErro.ts), exigirLinhaGravada() (src/lib/write-guard.ts), useDemo() (src/contexts/demo-context.ts), corsPara() (supabase/functions/_shared/cors.ts), fetchComPrazo() (supabase/functions/_shared/fetch-timeout.ts), q() (scripts/supabase_snapshot/snapshot.py), getActiveOrgId() (src/integrations/supabase/withOrg.ts), useConfirmarAcao() (src/hooks/useConfirmarAcao.ts), mockFramerMotion() (src/test/mockFramerMotion.ts)
- consulta local: `graphify query "<pergunta>"`, `graphify path "<A>" "<B>"`, `graphify explain "<X>"`

## Hotspots (arquivos mais alterados, 90 dias)
- CHANGELOG.md (51)
- docs/auditoria-planejado/02-gaps-enterprise.md (40)
- docs/plano-execucao-2026-12-25/plano_200_etapas.csv (33)
- src/integrations/supabase/types.ts (22)
- docs/auditoria-planejado/01-funcionalidades-frontend.md (16)
- package-lock.json (16)
- package.json (16)
- src/components/lux/CompanyDetailModal.tsx (16)
- src/components/lux/LushaIntelligenceView.tsx (16)
- supabase/functions/gmaps-proxy/index.ts (13)
- supabase/functions/workflow-engine/execucao.ts (13)
- docs/auditoria-planejado/08-reverificacao-2026-12-05.md (12)
- src/components/lux/CompaniesView.tsx (12)
- src/components/lux/EditCompanyDialog.tsx (12)
- src/components/lux/OrganizationsView.tsx (12)

## Workflows
- `automation-local.yml` — Automação local (pull_request, push, workflow_dispatch)
- `avisar-falha.yml` — Avisar falha (workflow_call)
- `ci.yml` — CI Pipeline (pull_request, push, schedule, workflow_dispatch; cron 17 9 * * *)
- `contexto.yml` — Contexto para agentes de IA (10 min) (push, schedule, workflow_dispatch; cron 3 * * * *)
- `db-migrations.yml` — Database Migrations (pull_request, push, schedule, workflow_dispatch; cron 41 4 * * *)
- `dependency-review.yml` — Dependency Review (pull_request)
- `deploy-watchdog.yml` — Deploy Watchdog (schedule, workflow_dispatch; cron */30 * * * *)
- `edge-functions-deploy.yml` — Edge Functions Deploy (pull_request, push, workflow_dispatch)
- `edge-tests-daily.yml` — Edge Functions Daily Tests (Deno) (pull_request, schedule, workflow_dispatch; cron 0 7 * * *)
- `functions-retirement.yml` — Functions Retirement (push, workflow_dispatch)
- `graphify-diario.yml` — Grafo do Graphify (diario) (schedule, workflow_dispatch; cron 17 6 * * *)
- `guarda-producao.yml` — Guarda diario de producao (schedule, workflow_dispatch; cron 37 9 * * *)
- `inventario-estado-semanal.yml` — Inventário do estado real (semanal) (schedule, workflow_dispatch; cron 23 10 * * 1)
- `producao-x-main.yml` — Producao x main (semanal) (schedule, workflow_dispatch; cron 41 10 * * 1)
- `production-smoke.yml` — Production Smoke Test (deployment_status, schedule, workflow_dispatch; cron 0 9 * * *)
- `tipos-do-banco.yml` — Tipos do banco (pull_request, push, workflow_dispatch)
- `vigia-rotinas.yml` — Vigia de rotinas (workflow_run)

## Scripts npm
- `maintenance:doctor`: `sh scripts/maintenance/run.sh doctor --root .`
- `maintenance:check`: `sh scripts/maintenance/run.sh check --root . --ref origin/main`
- `maintenance:heal`: `sh scripts/maintenance/run.sh heal --root . --ref origin/main`
- `test:maintenance`: `node --test scripts/maintenance/maintenance.unit.mjs`
- `dev`: `node scripts/patch-mcp-plugin.mjs && vite`
- `patch:mcp-plugin`: `node scripts/patch-mcp-plugin.mjs`
- `postinstall`: `node scripts/patch-mcp-plugin.mjs`
- `prebuild`: `node scripts/patch-mcp-plugin.mjs`
- `build`: `vite build`
- `generate-audit-pdf`: `bun scripts/generate-audit-pdf.ts`
- `build:dev`: `vite build --mode development`
- `lint`: `eslint .`
- `preview`: `vite preview`
- `test`: `vitest run`
- `test:coverage`: `vitest run --coverage`
- `test:e2e`: `playwright test`
- `test:watch`: `vitest`
- `format`: `prettier --write .`
- `prepare`: `husky`
- `analyze`: `vite-bundle-visualizer`
- `graph:setup`: `bash scripts/graphify/setup.sh`
- `graph:update`: `graphify update .`
- `test:grants`: `bash scripts/check-function-grants.sh`
- `test:audit-triggers`: `bash scripts/check-audit-triggers.sh`
- `test:auth-gates`: `bash scripts/check-auth-gates.sh`
- `test:reaper-dlq`: `bash scripts/check-reaper-dlq.sh`
- `test:fila-corrida`: `bash scripts/check-fila-sem-duplicata.sh`
- `db:start`: `supabase start`
- `db:stop`: `supabase stop`
- `db:new`: `supabase migration new`
- `db:diff`: `supabase db diff --local --schema public`
- `db:reset`: `supabase db reset`
- `db:lint`: `bash scripts/check-migrations.sh`
- `db:verify`: `npm run db:lint && supabase db reset`
- `db:status`: `supabase migration list --linked`
- `db:tamanhos`: `bash scripts/medir-tamanho-relacoes.sh`
- `db:plan`: `supabase db push --dry-run --linked`
- `contexto:ia`: `node scripts/ai-context/gerar.mjs --out docs/contexto/codigo`
- `contexto:ia:test`: `node --test scripts/ai-context/gerar.unit.mjs`
- `contexto:regras`: `python3 scripts/regras_negocio/generate.py --repo . --out docs/contexto/regras --profile regras --schema-snapshot docs/contexto/supabase --index-path docs/contexto/00-INDEX.md --no-pointer`
- `contexto:supabase`: `SNAPSHOT_DIR=docs/contexto/supabase python3 scripts/supabase_snapshot/snapshot.py`
- `inventario:edges`: `node scripts/inventario/gerar-repo.mjs`
- `inventario:edges:test`: `node --test scripts/inventario/mudou-conteudo.unit.mjs`
- `inventario:crons`: `node scripts/inventario/gerar-crons.mjs`
- `inventario:crons:check`: `node scripts/inventario/gerar-crons.mjs --check`
- `inventario:crons:test`: `node --test scripts/inventario/crons.unit.mjs`
- `lint:ratchet`: `node scripts/ci/lint-ratchet.mjs`
- `lint:ratchet:update`: `node scripts/ci/lint-ratchet.mjs --update-baseline`
- `lint:ratchet:test`: `node --test scripts/ci/lint-ratchet.unit.mjs`
- `org:fixture`: `node scripts/ci/gerar-org-scoped-fixture.mjs`
- `org:fixture:check`: `node scripts/ci/gerar-org-scoped-fixture.mjs --check`
- `automation:doctor`: `node scripts/automation.mjs doctor`
- `automation:test`: `node scripts/automation.mjs test`
- `automation:check`: `node scripts/automation.mjs check --ref HEAD`
- `automation:heal`: `node scripts/automation.mjs heal --ref origin/main`
- `automation:nightly`: `node scripts/automation.mjs nightly --ref origin/main`
- `automation:graph`: `node scripts/automation.mjs graph`
- `automation:status`: `node scripts/automation.mjs graph status`
- `automation:install-hooks`: `node scripts/automation.mjs install-hooks`
- `automation:uninstall-hooks`: `node scripts/automation.mjs uninstall-hooks`

## Documentos (raiz e docs/)
- `AGENTS.md` — AGENTS.md — Promo Lux V2 (LUX IA) (207 linhas)
- `CHANGELOG.md` — Changelog (194 linhas)
- `CLAUDE.md` (2 linhas)
- `CONTRIBUTING.md` — 📐 Guia de Contribuição — LUX IA (72 linhas)
- `README.md` — LUX IA — Sistema de Prospecção B2B Inteligente (285 linhas)
- `SECURITY.md` — Politica de Seguranca (82 linhas)
- `docs/AUDITORIA-FUNCIONALIDADES.md` — Auditoria de Funcionalidades — Promo_Lux_V2 (134 linhas)
- `docs/AUDITORIA_BACKEND_SENIOR.md` — Auditoria Back-End Sênior — LUX IA (143 linhas)
- `docs/AUDITORIA_FINAL_LUX_IA.md` — 📝 Relatório de Auditoria Enterprise — LUX IA (v10.0) (94 linhas)
- `docs/AUDITORIA_FIRECRAWL.md` — Auditoria de Paridade — LUX IA vs Firecrawl (237 linhas)
- `docs/AUDITORIA_TECNICA_SCORECARD.md` (223 linhas)
- `docs/AUTOMACAO_LOCAL.md` — Automação local — Promo_Lux_V2 (211 linhas)
- `docs/DATA_DICTIONARY.md` — Dicionário de Dados — negócio → tabela (273 linhas)
- `docs/ESTADO_ATUAL.md` — ESTADO ATUAL DO SISTEMA — LUX IA (237 linhas)
- `docs/FUNCIONALIDADES.md` — LUX IA — Análise Executiva de Funcionalidades (457 linhas)
- `docs/FUNCOES_SEM_USO.md` — Funções e visões do banco sem uso (lista conferida) (76 linhas)
- `docs/GAPS-ENTERPRISE.md` — LUX IA — Gaps Enterprise (482 linhas)
- `docs/INTEGRACAO-SINGU-CONTRATO-ENVIO.md` — Contrato de envio de empresas do Lux ao Singu (E184) (157 linhas)
- `docs/LGPD-DPA.md` — DPA — Acordo de Tratamento de Dados com Operadores (LGPD art. 39) (116 linhas)
- `docs/LGPD-DPIA.md` — DPIA — Avaliação de Impacto à Proteção de Dados (LGPD art. 38 / ANPD) (69 linhas)
- `docs/LGPD-ROPA.md` — ROPA — Registro das Operações de Tratamento (LGPD art. 37) (94 linhas)
- `docs/LGPD.md` — 🛡️ Relatório de Conformidade LGPD — LUX IA (189 linhas)
- `docs/LUSHA-INTEGRATION.md` — Lusha Intelligence — Integração LUX (182 linhas)
- `docs/ORACLE_V2.md` — Oracle v2 — Runbook (139 linhas)
- `docs/apify-mock-mode.md` — Apify Mock Mode (Dev / E2E) (51 linhas)
- `docs/auditoria-backend-2026-07-12.md` — Auditoria Profunda de Back-End — LUX IA (106 linhas)
- `docs/auditoria-branches-261231.md` — Auditoria de branches — 31/12/2026 (217 linhas)
- `docs/auth.md` — Estratégia de Autenticação — LUX IA (81 linhas)
- `docs/contrato-de-entrada.md` — Contrato de entrada das edge functions (260 linhas)
- `docs/edge-functions.md` — Edge Functions — Documentação (436 linhas)
- `docs/erd.md` — 🗺️ Diagrama Entidade-Relacionamento (ERD) (174 linhas)
- `docs/performance.md` — Performance — baseline, orçamento e como medir (196 linhas)
- `docs/pesquisa-oss-linkedin-enrichment.md` — Levantamento OSS — Descoberta de Email/Telefone a partir do LinkedIn (205 linhas)
- `docs/prod-readiness.md` — Prod-Readiness — LUX IA (`adm01-debug/Promo_Lux_V2`) (157 linhas)
- `docs/schema-tabelas-principais.md` — Schema das Tabelas Principais — LUX IA (38 linhas)
- `docs/state-machines.md` — Ciclo de vida: lead, negócio e campanha (196 linhas)
- `docs/validation-inventory.md` — Inventário de validação de payload das edge functions (SC20) (150 linhas)
- `docs/webhooks.md` — Webhooks — Guia de Integração (160 linhas)
- subpastas de docs/: docs/adr (31), docs/plano-execucao-2026-12-25 (28), docs/auditoria-planejado (14), docs/qa (13), docs/agentes (7), docs/estado (7), docs/runbooks (6), docs/auditoria-design (4), docs/auditoria-orfaos (3), docs/pendencias (3), docs/garimpo (2), docs/auditoria (1), docs/audits (1), docs/contexto (1), docs/lgpd (1), docs/resgate-bd-docker (1), docs/seguranca (1)
- CHANGELOG topo: [2026-07 a 2026-12] — resumo do período

## Últimos commits
- 2026-12-31 `93bc498` docs(auditoria): registra a auditoria de branches de 31/12/2026 (#969)
- 2026-12-31 `e08b66f` fix(edge): expurgo de exportações não devolve mais o erro do banco (#968)
- 2026-12-31 `9ded574` fix(front): recupera correções de tela que ficaram fora da main (#967)
- 2026-12-31 `4e5de31` feat(exportacao): todo download de planilha deixa rastro de quem baixou (E177/E090) (#965)
- 2026-12-31 `898e3d3` fix(volta): desfazer do pacote #949 devolve o original de fato (banco antes x depois) (#961)
- 2026-12-31 `ce73b7a` fix(e2e): teste de tela com login nao passa mais medindo a tela de login (#963)
- 2026-12-31 `c350336` docs(garimpo): recontagem do F6 por artefato - 101 das 156 etapas ja estao feitas (#958)
- 2026-12-31 `fe5c48b` feat(db): proibe registro sem empresa dona (E022/A-024) com guard de CI (#960)
- 2026-12-31 `53985a5` chore: atualiza o grafo do Graphify [auto] (#959)
- 2026-12-31 `68ba501` chore(deps): sobe @hookform/resolvers para o patch 7.0.41 (#957)
- 2026-12-30 `e8560a9` chore(deps): supabase-js 2.121.0, lucide-react 1.97.0 e mcp-js 3.7.3 fixo (#956)
- 2026-12-30 `6a59518` resgate: E180 (ROPA/LGPD) e E101 sobre a main atual, sem perder o plano (#948)
- 2026-12-31 `af02d46` fix(ci): validação de migration cancela o run anterior em vez de empilhar (#878)
- 2026-12-30 `9dc46bf` docs(garimpo): inventario da onda 1 nas 6 fontes + religa o dialogo de preferencias orfao (#953)
- 2026-12-30 `fcfa400` fix(deps): sobe ws e js-yaml que quebram o portao de auditoria (#954)

## Arquivos deste diretório
- `docs/contexto/codigo/rotas.json`
- `docs/contexto/codigo/modulos.json`
- `docs/contexto/codigo/componentes.json`
- `docs/contexto/codigo/hooks.json`
- `docs/contexto/codigo/edge-functions.json`
- `docs/contexto/codigo/banco.json`
- `docs/contexto/codigo/ferramentas.json`
- `docs/contexto/codigo/scripts.json`
- `docs/contexto/codigo/testes.json`
- `docs/contexto/codigo/logica.json`
- `docs/contexto/codigo/grafo.json`
- `docs/contexto/codigo/grafo-arestas.json`
- `docs/contexto/codigo/convencoes.json`
- `docs/contexto/codigo/grafo-graphify.json`
- `docs/contexto/codigo/baseline.json`
- `docs/contexto/codigo/manifest.json` (commit, data, hashes, erros — único arquivo com data/hora)
