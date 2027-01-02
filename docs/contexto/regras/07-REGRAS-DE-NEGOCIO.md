# 07 · REGRAS DE NEGÓCIO

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `d4e9a3950d` · branch `main` · 2027-01-02 10:22 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## A. Regras escritas por humanos (`manual/` — prioridade máxima, nunca sobrescrito)

_Nenhum arquivo em `manual/`. Copie `manual/TEMPLATE-regras-de-negocio.md` para `manual/regras.md` e preencha._

## B. Quem pode ver/alterar o quê (RLS — conforme migrations do repo; schema real em `06`)

| Tabela | Política | Comando | Roles | Modo | USING | WITH CHECK |
|---|---|---|---|---|---|---|
| `profiles` | Users can view own profile | SELECT | authenticated | permissive | `auth.uid() = id` |  |
| `profiles` | Users can update own profile | UPDATE | authenticated | permissive | `auth.uid() = id` |  |
| `profiles` | Users can insert own profile | INSERT | authenticated | permissive |  | `auth.uid() = id` |
| `companies` | Service can manage companies | ALL | service_role | permissive | `true` | `true` |
| `scrape_jobs` | Service can manage scrape_jobs | ALL | service_role | permissive | `true` | `true` |
| `workflows` | Service can manage workflows | ALL | service_role | permissive | `true` | `true` |
| `workflow_runs` | Service can manage workflow_runs | ALL | service_role | permissive | `true` | `true` |
| `campaigns` | Service can manage campaigns | ALL | service_role | permissive | `true` | `true` |
| `notifications` | Service can manage notifications | ALL | service_role | permissive | `true` | `true` |
| `stakeholders` | Service can manage stakeholders | ALL | service_role | permissive | `true` | `true` |
| `scrape_results` | Service can manage scrape_results | ALL | service_role | permissive | `true` | `true` |
| `intent_signals` | Service can manage intent_signals | ALL | service_role | permissive | `true` | `true` |
| `ipc_config` | Service can manage ipc_config | ALL | service_role | permissive | `true` | `true` |
| `agent_chat_messages` | Users can read own messages | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `agent_chat_messages` | Users can insert own messages | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `agent_chat_messages` | Users can delete own messages | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `profiles` | Users can delete own profile | DELETE | authenticated | permissive | `id = auth.uid()` |  |
| `realtime.messages` | Users can only listen to own channels | SELECT | authenticated | permissive | `realtime.topic() = ('private:' \|\| auth.uid()::text)` |  |
| `organizations` | Authenticated users can create organizations | INSERT | authenticated | permissive |  | `owner_id = auth.uid()` |
| `audit_logs` | Service can manage audit logs | ALL | service_role | permissive | `true` | `true` |
| `deals` | Service manage deals | ALL | service_role | permissive | `true` | `true` |
| `api_keys` | Service manage api_keys | ALL | service_role | permissive | `true` | `true` |
| `webhooks` | Service manage webhooks | ALL | service_role | permissive | `true` | `true` |
| `webhook_deliveries` | Service manage deliveries | ALL | service_role | permissive | `true` | `true` |
| `deal_stages` | Members view deal_stages | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `deal_stages` | Admins manage deal_stages insert | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `deal_stages` | Admins manage deal_stages update | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `deal_stages` | Admins delete deal_stages | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `deal_activities` | SDR+ insert deal_activities | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `deal_activities` | SDR+ update deal_activities | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'sdr')` | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `deal_activities` | Admins delete deal_activities | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `deal_tasks` | SDR+ insert deal_tasks | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `deal_tasks` | SDR+ update deal_tasks | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'sdr')` | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `deal_tasks` | Admins delete deal_tasks | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `workflow_runs` | Members view workflow_runs | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `workflow_runs` | SDR+ insert workflow_runs | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `workflow_runs` | SDR+ update workflow_runs | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'sdr')` | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `workflow_runs` | Admins delete workflow_runs | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `scrape_jobs` | Members view scrape_jobs | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `intent_signals` | Members view intent_signals | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `intent_signals` | SDR+ insert intent_signals | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `intent_signals` | SDR+ update intent_signals | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'sdr')` | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `intent_signals` | Admins delete intent_signals | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `ipc_config` | Members view ipc_config | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `ipc_config` | Admins manage ipc_config insert | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `ipc_config` | Admins manage ipc_config update | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `ipc_config` | Admins delete ipc_config | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `webhook_deliveries` | Admins view deliveries | SELECT | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `campaign_recipients` | Org members view recipients | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `campaign_recipients` | SDR+ insert recipients | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `campaign_recipients` | SDR+ update recipients | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'sdr')` | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `campaign_recipients` | Admin delete recipients | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `campaign_events` | Org members view events | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `campaign_messages` | Org members view messages | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `campaign_messages` | SDR+ insert messages | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `campaign_messages` | Admin delete messages | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `campaign_replies` | Org members view replies | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `api_request_logs` | Service manage api_request_logs | ALL | service_role | permissive | `true` | `true` |
| `email_accounts` | Insert email accounts by scope | INSERT | authenticated | permissive |  | `(scope_type = 'user' AND user_id = auth.uid()) OR (scope_type = 'organization' AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role))` |
| `email_accounts` | Update email accounts by scope | UPDATE | authenticated | permissive | `(scope_type = 'user' AND user_id = auth.uid()) OR (scope_type = 'organization' AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role))` | `(scope_type = 'user' AND user_id = auth.uid()) OR (scope_type = 'organization' AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role))` |
| `email_accounts` | Delete email accounts by scope | DELETE | authenticated | permissive | `(scope_type = 'user' AND user_id = auth.uid()) OR (scope_type = 'organization' AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role))` |  |
| `email_accounts` | Service manage email_accounts | ALL | service_role | permissive | `true` | `true` |
| `email_sync_log` | View sync log by account scope | SELECT | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.email_accounts ea WHERE ea.id = email_sync_log.email_account_id AND ( (ea.scope_type = 'user' AND ea.user_id = auth.uid()) OR (ea.scope_type = 'organization' AND public.is_org_member(ea.organization_id, auth.uid())) ) )` |  |
| `email_sync_log` | Service manage email_sync_log | ALL | service_role | permissive | `true` | `true` |
| `oauth_sandbox_snapshots` | Members view oauth snapshots | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `oauth_sandbox_snapshots` | Admins insert oauth snapshots | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid()` |
| `oauth_sandbox_snapshots` | Admins update oauth snapshots | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` |
| `oauth_sandbox_snapshots` | Admins delete oauth snapshots | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` |  |
| `org_violation_alert_settings` | Admins can read settings | SELECT | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `org_violation_alert_settings` | Admins can upsert settings | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `org_violation_alert_settings` | Admins can update settings | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `org_violation_alerts` | Admins can view alerts | SELECT | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `ponto_registros` | Users can view their own registros | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `ponto_registros` | Users can insert their own registros | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `ponto_registros` | Admins can view all registros in their org | SELECT | public | permissive | `EXISTS ( SELECT 1 FROM public.organization_members WHERE organization_id = public.ponto_registros.organization_id AND user_id = auth.uid() AND role = 'admin' )` |  |
| `ponto_ajustes` | Users can view their own ajustes | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `ponto_ajustes` | Users can request adjustments | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `ponto_ajustes` | Admins can manage adjustments | ALL | public | permissive | `EXISTS ( SELECT 1 FROM public.organization_members WHERE organization_id = public.ponto_ajustes.organization_id AND user_id = auth.uid() AND role = 'admin' )` |  |
| `ponto_configuracoes` | Everyone in org can view configs | SELECT | public | permissive | `EXISTS ( SELECT 1 FROM public.organization_members WHERE organization_id = public.ponto_configuracoes.organization_id AND user_id = auth.uid() )` |  |
| `ponto_configuracoes` | Admins can update configs | UPDATE | public | permissive | `EXISTS ( SELECT 1 FROM public.organization_members WHERE organization_id = public.ponto_configuracoes.organization_id AND user_id = auth.uid() AND role = 'admin' )` |  |
| `ponto_banco_horas` | Users can view their own balance | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `ponto_banco_horas` | Admins can view and update balance | ALL | public | permissive | `EXISTS ( SELECT 1 FROM public.organization_members WHERE organization_id = public.ponto_banco_horas.organization_id AND user_id = auth.uid() AND role = 'admin' )` |  |
| `idempotency_keys` | Users can insert their own idempotency keys | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `health_checks` | Health checks are viewable by authenticated users | SELECT | public | permissive | `auth.role() = 'authenticated'` |  |
| `feature_flags` | Feature flags are viewable by org | SELECT | public | permissive | `organization_id IS NULL OR organization_id = public.default_org_for_current_user()` |  |
| `feature_flags` | feature_flags_service_role | ALL | service_role | permissive | `true` | `true` |
| `circuit_breakers` | Circuit breakers are viewable by authenticated users | SELECT | public | permissive | `auth.role() = 'authenticated'` |  |
| `idempotency_keys` | Users can view their own idempotency keys | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `idempotency_keys` | Users can create their own idempotency keys | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `user_roles` | Users can view their own roles | SELECT | authenticated | permissive | `auth.uid() = user_id` |  |
| `user_roles` | Service role can manage user roles | ALL | service_role | permissive | `true` | `true` |
| `ipc_config` | Users can view org ipc_config | SELECT | public | permissive | `organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() )` |  |
| `ipc_config` | Users can manage org ipc_config | ALL | public | permissive | `organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role IN ('admin', 'sdr') )` | `organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role IN ('admin', 'sdr') )` |
| `oauth_sandbox_snapshots` | Users can view org oauth_snapshots | SELECT | public | permissive | `organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() )` |  |
| `oauth_sandbox_snapshots` | Users can manage org oauth_snapshots | ALL | public | permissive | `organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role = 'admin' )` | `organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role = 'admin' )` |
| `automation_alerts` | Users can manage their own alerts | ALL | public | permissive | `auth.uid() = user_id` |  |
| `automation_steps` | Users can view their organization's automation steps | SELECT | public | permissive | `organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() )` | `organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() )` |
| `email_suppressions` | Membros podem adicionar supressões manualmente | INSERT | authenticated | permissive |  | `public.is_org_member(organization_id, auth.uid())` |
| `email_suppressions` | Membros podem atualizar supressões da sua organização | UPDATE | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` | `public.is_org_member(organization_id, auth.uid())` |
| `email_suppressions` | Membros podem remover supressões da sua organização | DELETE | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `db_health_snapshots` | Admins can view db health snapshots | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `scrape_queue` | Org members view scrape queue | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `scrape_dead_letter` | Org members view dead letter | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `partition_policies` | Admins gerenciam políticas de partição | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `partition_advisories` | Admins veem recomendações de partição | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `partition_advisories` | Admins reconhecem recomendações de partição | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `automation_execution_logs` | Membros veem logs de automação da sua organização | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `automation_execution_logs` | Membros registram logs na sua organização | INSERT | authenticated | permissive |  | `public.is_org_member(organization_id, auth.uid())` |
| `dlq_health_snapshots` | Org members can read DLQ snapshots | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `dlq_alert_settings` | Org members can read DLQ alert settings | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `dlq_alert_settings` | Org admins can insert DLQ alert settings | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `dlq_alert_settings` | Org admins can update DLQ alert settings | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `dlq_alert_settings` | Org admins can delete DLQ alert settings | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `dlq_alert_history` | Org members can read DLQ alert history | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `api_latency_snapshots` | Membros veem snapshots de latência da sua organização | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `api_latency_alert_settings` | Membros veem config de alerta de latência | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `api_latency_alert_settings` | Admins inserem config de alerta de latência | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `api_latency_alert_settings` | Admins atualizam config de alerta de latência | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `api_latency_alert_settings` | Admins removem config de alerta de latência | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `api_latency_alert_history` | Membros veem histórico de alerta de latência | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `lusha_dm_search_history` | Users manage own dm history | ALL | public | permissive | `auth.uid() = user_id` | `auth.uid() = user_id` |
| `lusha_contacts` | lc_select | SELECT | public | permissive | `organization_id = public.default_org_for_current_user()` |  |
| `lusha_contacts` | lc_update | UPDATE | public | permissive | `organization_id = public.default_org_for_current_user()` |  |
| `lusha_contacts` | lc_delete | DELETE | public | permissive | `organization_id = public.default_org_for_current_user()` |  |
| `lusha_contacts` | lc_service_role | ALL | service_role | permissive | `true` | `true` |
| `lusha_search_sessions` | lss_insert | INSERT | public | permissive |  | `user_id = auth.uid() AND organization_id = public.default_org_for_current_user()` |
| `lusha_search_sessions` | lss_service_role | ALL | service_role | permissive | `true` | `true` |
| `lusha_credit_usage_log` | org_members_view_credit_usage | SELECT | authenticated | permissive | `organization_id IS NOT NULL AND public.is_org_member(organization_id, auth.uid())` |  |
| `lusha_credit_usage_log` | service_role_full_credit_usage | ALL | service_role | permissive | `true` | `true` |
| `oracle_rate_limits` | org_members_view_rate_limits | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `oracle_rate_limits` | service_role_full_rate_limits | ALL | service_role | permissive | `true` | `true` |
| `circuit_breaker_snapshots` | Snapshots visíveis a autenticados | SELECT | authenticated | permissive | `true` |  |
| `circuit_breaker_snapshots` | Service role gerencia snapshots | ALL | service_role | permissive | `true` | `true` |
| `circuit_breaker_alert_settings` | Admins leem settings | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `circuit_breaker_alert_settings` | Admins alteram settings | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `circuit_breaker_alert_settings` | Service role gerencia settings | ALL | service_role | permissive | `true` | `true` |
| `circuit_breaker_alert_history` | Admins leem histórico | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `circuit_breaker_alert_history` | Service role gerencia histórico | ALL | service_role | permissive | `true` | `true` |
| `vault_cookie_snapshots` | Authenticated can read vault snapshots | SELECT | authenticated | permissive | `true` |  |
| `vault_cookie_alert_history` | Authenticated can read vault alerts | SELECT | authenticated | permissive | `true` |  |
| `scrape_worker_state` | worker state readable by authenticated | SELECT | authenticated | permissive | `true` |  |
| `org_scrape_rate_limits` | Org members view rate limits | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `company_reviews` | org members read company_reviews | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `company_reviews` | org members write company_reviews | INSERT | authenticated | permissive |  | `public.is_org_member(organization_id, auth.uid())` |
| `company_reviews` | org members update company_reviews | UPDATE | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` | `public.is_org_member(organization_id, auth.uid())` |
| `company_reviews` | org members delete company_reviews | DELETE | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `org_proxies` | org admins read org_proxies | SELECT | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `org_proxies` | org admins insert org_proxies | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `org_proxies` | org admins update org_proxies | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `org_proxies` | org admins delete org_proxies | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `places_api_usage` | Members can read org places usage | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `web_scrape_queue` | web_scrape_queue_org_select | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `web_scrape_results` | web_scrape_results_org_select | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `web_scrape_dead_letter` | web_scrape_dl_org_select | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `robots_cache` | robots_cache_read_all | SELECT | authenticated | permissive | `true` |  |
| `pg_net_health_snapshots` | admins read pg_net snapshots | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `instagram_scrape_queue` | org members read ig queue | SELECT | authenticated | permissive | `organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid())` |  |
| `instagram_scrape_results` | org members read ig results | SELECT | authenticated | permissive | `organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid())` |  |
| `instagram_scrape_dead_letter` | org members read ig dlq | SELECT | authenticated | permissive | `organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid())` |  |
| `qa_test_runs` | qa_runs_read_authenticated | SELECT | authenticated | permissive | `true` |  |
| `qa_test_runs` | qa_runs_service_role_all | ALL | service_role | permissive | `true` | `true` |
| `qa_reaper_runs` | authenticated can read reaper runs | SELECT | authenticated | permissive | `true` |  |
| `qa_reaper_runs` | service_role manages reaper runs | ALL | service_role | permissive | `true` | `true` |
| `reaper_alert_settings` | admins read reaper settings | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `reaper_alert_settings` | admins update reaper settings | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `reaper_alert_settings` | service_role manages reaper settings | ALL | service_role | permissive | `true` | `true` |
| `reaper_alert_history` | authenticated read reaper history | SELECT | authenticated | permissive | `true` |  |
| `reaper_alert_history` | service_role manages reaper history | ALL | service_role | permissive | `true` | `true` |
| `sla_alert_settings` | sla_alert_settings_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `sla_alert_settings` | sla_alert_settings_admin_insert | INSERT | authenticated | permissive |  | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `sla_alert_settings` | sla_alert_settings_admin_update | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `sla_alert_history` | sla_alert_history_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `sla_snapshots` | sla_snapshots_auth_select | SELECT | authenticated | permissive | `true` |  |
| `cnpj_enrich_queue` | cnpj_queue_read_own | SELECT | authenticated | permissive | `requested_by = auth.uid()` |  |
| `cnpj_enrich_queue` | cnpj_queue_insert_own | INSERT | authenticated | permissive |  | `requested_by = auth.uid()` |
| `queue_sla_defaults` | queue_sla_defaults_select | SELECT | authenticated | permissive | `true` |  |
| `queue_sla_defaults` | queue_sla_defaults_admin_insert | INSERT | authenticated | permissive |  | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `queue_sla_defaults` | queue_sla_defaults_admin_update | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `queue_sla_history` | queue_sla_history_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `sla_autotune_runs` | sla_autotune_runs_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `apollo_search_cache` | apollo_cache_service_all | ALL | service_role | permissive | `true` | `true` |
| `apollo_rate_state` | apollo_rate_service_all | ALL | service_role | permissive | `true` | `true` |
| `api_rate_limits` | users_view_own_api_rate_limits | SELECT | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.api_keys k WHERE k.id = api_rate_limits.api_key_id AND k.user_id = auth.uid() )` |  |
| `api_rate_limits` | service_role_full_api_rate_limits | ALL | service_role | permissive | `true` | `true` |
| `lead_scores` | Members view lead_scores | SELECT | authenticated | permissive | `organization_id is null and user_id = auth.uid() or public.is_org_member(organization_id, auth.uid())` |  |
| `lead_scores` | Members upsert own lead_scores | INSERT | authenticated | permissive |  | `public.is_org_member(organization_id, auth.uid())` |
| `lead_scores` | Members update lead_scores | UPDATE | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` | `public.is_org_member(organization_id, auth.uid())` |
| `lead_scores` | Admins delete lead_scores | DELETE | authenticated | permissive | `organization_id is null and user_id = auth.uid() or public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `lead_scores` | Service manage lead_scores | ALL | service_role | permissive | `true` | `true` |
| `dashboard_layouts` | Users view own dashboard_layouts | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `dashboard_layouts` | Users delete own dashboard_layouts | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `dashboard_layouts` | Service manage dashboard_layouts | ALL | service_role | permissive | `true` | `true` |
| `deal_predictions` | Members upsert deal_predictions | INSERT | authenticated | permissive |  | `public.is_org_member(organization_id, auth.uid())` |
| `deal_predictions` | Members update deal_predictions | UPDATE | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` | `public.is_org_member(organization_id, auth.uid())` |
| `deal_predictions` | Admins delete deal_predictions | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `deal_predictions` | Service manage deal_predictions | ALL | service_role | permissive | `true` | `true` |
| `changelog_entries` | Authenticated view changelog | SELECT | authenticated | permissive | `true` |  |
| `changelog_entries` | Service manage changelog | ALL | service_role | permissive | `true` | `true` |
| `scheduled_reports` | Users view own scheduled_reports | SELECT | authenticated | permissive | `user_id = auth.uid() and deleted_at is null` |  |
| `scheduled_reports` | Service manage scheduled_reports | ALL | service_role | permissive | `true` | `true` |
| `scheduled_report_runs` | Users view own scheduled_report_runs | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `scheduled_report_runs` | Service manage scheduled_report_runs | ALL | service_role | permissive | `true` | `true` |
| `bulk_imports` | Users view own bulk_imports | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `bulk_imports` | Users insert own bulk_imports | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `bulk_imports` | Service manage bulk_imports | ALL | service_role | permissive | `true` | `true` |
| `role_permissions` | Members view role_permissions | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `role_permissions` | Service manage role_permissions | ALL | service_role | permissive | `true` | `true` |
| `dashboard_layouts` | Users insert own dashboard_layouts | INSERT | authenticated | permissive |  | `user_id = auth.uid() and (organization_id is null or public.is_org_member(organization_id, auth.uid()))` |
| `dashboard_layouts` | Users update own dashboard_layouts | UPDATE | authenticated | permissive | `user_id = auth.uid()` | `user_id = auth.uid() and (organization_id is null or public.is_org_member(organization_id, auth.uid()))` |
| `deal_lost_reasons` | Members view lost reasons | SELECT | authenticated | permissive | `organization_id IS NOT NULL AND public.is_org_member(organization_id, auth.uid())` |  |
| `deal_lost_reasons` | SDR+ insert lost reasons | INSERT | authenticated | permissive |  | `organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `deal_lost_reasons` | SDR+ update lost reasons | UPDATE | authenticated | permissive | `organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'sdr')` | `organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `deal_lost_reasons` | Admins delete lost reasons | DELETE | authenticated | permissive | `organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `sales_goals` | Members view goals | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `sales_goals` | SDR+ insert goals | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `sales_goals` | SDR+ update goals | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'sdr')` | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `sales_goals` | Admins delete goals | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `satisfaction_surveys` | Members view surveys | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `satisfaction_surveys` | SDR+ insert surveys | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `satisfaction_surveys` | SDR+ update surveys | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'sdr')` | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `satisfaction_surveys` | Admins delete surveys | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `satisfaction_responses` | Members view responses | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `satisfaction_responses` | SDR+ insert responses | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'sdr')` |
| `satisfaction_responses` | Admins delete responses | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `email_templates` | Members view email_templates | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid()) and deleted_at is null` |  |
| `email_templates` | Members insert email_templates | INSERT | authenticated | permissive |  | `public.is_org_member(organization_id, auth.uid())` |
| `email_templates` | Members update email_templates | UPDATE | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` | `public.is_org_member(organization_id, auth.uid())` |
| `email_templates` | Admins delete email_templates | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `email_templates` | Service manage email_templates | ALL | service_role | permissive | `true` | `true` |
| `incidents` | Members view incidents | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid()) and deleted_at is null` |  |
| `incidents` | Members insert incidents | INSERT | authenticated | permissive |  | `public.is_org_member(organization_id, auth.uid())` |
| `incidents` | Members update incidents | UPDATE | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` | `public.is_org_member(organization_id, auth.uid())` |
| `incidents` | Admins delete incidents | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `incidents` | Service manage incidents | ALL | service_role | permissive | `true` | `true` |
| `data_subject_requests` | dsr_select_admin | SELECT | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` |  |
| `data_subject_requests` | dsr_insert_admin | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` |
| `data_subject_requests` | dsr_update_admin | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` |
| `pii_redaction_rules` | pii_rules_select_admin | SELECT | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` |  |
| `pii_redaction_rules` | pii_rules_write_admin | ALL | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` |
| `next_best_actions` | Members view next_best_actions | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `next_best_actions` | Members upsert next_best_actions | INSERT | authenticated | permissive |  | `public.is_org_member(organization_id, auth.uid())` |
| `next_best_actions` | Members update next_best_actions | UPDATE | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` | `public.is_org_member(organization_id, auth.uid())` |
| `next_best_actions` | Admins delete next_best_actions | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `next_best_actions` | Service manage next_best_actions | ALL | service_role | permissive | `true` | `true` |
| `warmup_profiles` | Members view warmup_profiles | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `warmup_profiles` | Admins insert warmup_profiles | INSERT | authenticated | permissive |  | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `warmup_profiles` | Admins update warmup_profiles | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `warmup_profiles` | Admins delete warmup_profiles | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` |  |
| `warmup_profiles` | Service manage warmup_profiles | ALL | service_role | permissive | `true` | `true` |
| `campaign_warmup_state` | Members view campaign_warmup_state | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `campaign_warmup_state` | Service manage campaign_warmup_state | ALL | service_role | permissive | `true` | `true` |
| `workflow_run_events` | Members view workflow_run_events | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `workflow_run_events` | Service manage workflow_run_events | ALL | service_role | permissive | `true` | `true` |
| `feature_flags` | Users can view their org feature flags | SELECT | public | permissive | `(auth.uid() IN ( SELECT organization_members.user_id FROM organization_members WHERE (organization_members.organization_id = feature_flags.organization_id)))` |  |
| `org_violation_alert_settings` | Admins can delete settings | DELETE | authenticated | permissive | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| `queue_sla_defaults` | queue_sla_defaults_admin_delete | DELETE | authenticated | permissive | `has_role(auth.uid(), 'admin'::app_role)` |  |
| `sla_alert_settings` | sla_alert_settings_admin_delete | DELETE | authenticated | permissive | `has_role(auth.uid(), 'admin'::app_role)` |  |
| `ipc_config` | Users can delete own ipc_config | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `workflow_runs` | Users can delete own workflow_runs | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `webhook_deliveries` | Admins replay deliveries | UPDATE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND status = 'pending' AND attempts = 0` |
| `feature_flags` | Authenticated users view global feature flags | SELECT | authenticated | permissive | `organization_id IS NULL` |  |
| `automation_execution_logs` | Admins removem logs de automação | DELETE | authenticated | permissive | `(organization_id IS NULL AND public.has_role(auth.uid(), 'admin'::public.app_role)) OR ( organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) )` |  |
| `org_retry_policies` | Org members view active policy | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `lusha_contacts` | lc_insert | INSERT | authenticated | permissive |  | `user_id = auth.uid() AND public.has_org_role(organization_id, auth.uid(), 'viewer'::public.app_role)` |
| `api_org_rate_limits` | service_role_full_api_org_rate_limits | ALL | service_role | permissive | `true` | `true` |
| `org_scrape_rate_limits` | Org admins manage rate limits | ALL | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin')` | `public.has_org_role(organization_id, auth.uid(), 'admin')` |
| `retry_policy_advisories` | Advisories select scoped | SELECT | authenticated | permissive | `(organization_id IS NULL AND public.has_role(auth.uid(), 'admin'::app_role)) OR (organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'admin'))` |  |
| `automation_execution_logs` | Admins removem logs de automacao escopado por organizacao | DELETE | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` |  |
| `workflows` | Members view workflows | SELECT | authenticated | permissive | `is_org_member(organization_id, auth.uid()) AND deleted_at IS NULL` |  |
| `api_keys` | Admins view api_keys | SELECT | authenticated | permissive | `has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND deleted_at IS NULL` |  |
| `webhooks` | Admins view webhooks | SELECT | authenticated | permissive | `has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND deleted_at IS NULL` |  |
| `email_accounts` | View own or shared email accounts | SELECT | authenticated | permissive | `(((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND is_org_member(organization_id, auth.uid()))) AND deleted_at IS NULL` |  |
| `email_suppressions` | Membros veem supressões da sua organização | SELECT | authenticated | permissive | `is_org_member(organization_id, auth.uid()) AND deleted_at IS NULL` |  |
| `organization_members` | Members can view co-members | SELECT | authenticated | permissive | `is_org_member(organization_id, auth.uid()) AND deleted_at IS NULL` |  |
| `org_credit_budgets` | org_credit_budgets_select_admin | SELECT | authenticated | permissive | `public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)` |  |
| `org_credit_budgets` | org_credit_budgets_service_role | ALL | service_role | permissive | `true` | `true` |
| `account_deletion_requests` | adr_select_own | SELECT | authenticated | permissive | `user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `account_deletion_requests` | adr_service_role | ALL | service_role | permissive | `true` | `true` |
| `org_function_rate_limits` | service_role_full_org_function_rate_limits | ALL | service_role | permissive | `true` | `true` |
| `client_error_reports` | Servico interno apenas | ALL | service_role | permissive | `true` | `true` |
| `auth_rate_limits` | Servico interno apenas | ALL | public | permissive | `false` | `false` |
| `api_request_logs` | Admins view org api_request_logs | SELECT | public | permissive | `organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.has_permission(organization_id, auth.uid(), 'integrations', 'view')` |  |
| `company_score_history` | Membros veem historico de nota da propria org | SELECT | authenticated | permissive | `organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'viewer')` |  |
| `company_score_history` | Service role grava historico de nota | INSERT | service_role | permissive |  | `true` |
| `feature_flags` | Admins insert feature flags | INSERT | authenticated | permissive |  | `public.has_role(auth.uid(), 'admin'::public.app_role) AND COALESCE((auth.jwt() ->> 'aal') = 'aal2', false)` |
| `feature_flags` | Admins update feature flags | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role) AND COALESCE((auth.jwt() ->> 'aal') = 'aal2', false)` | `public.has_role(auth.uid(), 'admin'::public.app_role) AND COALESCE((auth.jwt() ->> 'aal') = 'aal2', false)` |
| `company_lifecycle_history` | Membros leem historico de ciclo de vida | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `campaign_meetings` | Membros leem reunioes de campanha | SELECT | authenticated | permissive | `public.is_org_member(organization_id, auth.uid())` |  |
| `mirror_origins` | mirror_origins_read | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `circuit_breaker_snapshots` | circuit_breaker_snapshots_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `qa_reaper_runs` | qa_reaper_runs_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `qa_test_runs` | qa_test_runs_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `reaper_alert_history` | reaper_alert_history_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `robots_cache` | robots_cache_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `scrape_worker_state` | scrape_worker_state_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `sla_snapshots` | sla_snapshots_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `vault_cookie_alert_history` | vault_cookie_alert_history_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `vault_cookie_snapshots` | vault_cookie_snapshots_admin_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `mirror_suppliers` | mirror_suppliers_read | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `mirror_carriers` | mirror_carriers_read | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| … +132 linhas — lista completa em `context.json` | | | | | | |

## C. Restrições de dados (obrigatório / único / default / CHECK / FK / calculada)

| Tabela | Coluna | Regra |
|---|---|---|
| `companies` | `id` | PK; default gen_random_uuid() |
| `companies` | `name` | obrigatório |
| `companies` | `source` | default 'manual' |
| `companies` | `ipc_score` | default 0 |
| `companies` | `enriched` | default false |
| `companies` | `starred` | default false |
| `companies` | `raw_data` | default '{}' |
| `companies` | `created_at` | default now() |
| `companies` | `updated_at` | default now() |
| `companies` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `companies` | `organization_id` | default public.default_org_for_current_user() |
| `companies` | `version` | default 1 |
| `companies` | `visibility` | default 'org' |
| `companies` | `(tabela)` | constraint companies_lifecycle_stage_check CHECK (lifecycle_stage IN ('lead','mql','sql','oportunidade','cliente','churn')) |
| `scrape_jobs` | `id` | PK; default gen_random_uuid() |
| `scrape_jobs` | `name` | obrigatório |
| `scrape_jobs` | `status` | default 'pending'::public.scrape_job_status |
| `scrape_jobs` | `source` | default 'gmaps' |
| `scrape_jobs` | `config` | default '{}' |
| `scrape_jobs` | `results_count` | default 0 |
| `scrape_jobs` | `created_at` | default now() |
| `scrape_jobs` | `updated_at` | default now() |
| `scrape_jobs` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `scrape_jobs` | `organization_id` | default public.default_org_for_current_user() |
| `scrape_jobs` | `auto_sync` | default false |
| `scrape_jobs` | `extra_reviews` | default false |
| `scrape_results` | `id` | PK; default gen_random_uuid() |
| `scrape_results` | `job_id` | obrigatório; FK → scrape_jobs.id ON DELETE CASCADE |
| `scrape_results` | `company_id` | FK → companies.id ON DELETE SET NULL |
| `scrape_results` | `raw_data` | default '{}' |
| `scrape_results` | `processed` | default false |
| `scrape_results` | `created_at` | default now() |
| `scrape_results` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `scrape_results` | `organization_id` | default public.default_org_for_current_user() |
| `ipc_config` | `id` | PK; default gen_random_uuid() |
| `ipc_config` | `name` | default 'default' |
| `ipc_config` | `criteria` | default '{}' |
| `ipc_config` | `is_active` | default true |
| `ipc_config` | `created_at` | default now() |
| `ipc_config` | `updated_at` | default now() |
| `ipc_config` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `ipc_config` | `organization_id` | default public.default_org_for_current_user() |
| `workflows` | `id` | PK; default gen_random_uuid() |
| `workflows` | `name` | obrigatório |
| `workflows` | `status` | default 'draft'::public.workflow_status |
| `workflows` | `steps` | default '[]' |
| `workflows` | `config` | default '{}' |
| `workflows` | `leads_processed` | default 0 |
| `workflows` | `leads_qualified` | default 0 |
| `workflows` | `success_rate` | default 0 |
| `workflows` | `created_at` | default now() |
| `workflows` | `updated_at` | default now() |
| `workflows` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `workflows` | `organization_id` | default public.default_org_for_current_user() |
| `workflow_runs` | `id` | PK; default gen_random_uuid() |
| `workflow_runs` | `workflow_id` | obrigatório; FK → workflows.id ON DELETE CASCADE |
| `workflow_runs` | `status` | default 'pending' |
| `workflow_runs` | `results` | default '{}' |
| `workflow_runs` | `started_at` | default now() |
| `workflow_runs` | `created_at` | default now() |
| `workflow_runs` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `workflow_runs` | `organization_id` | default public.default_org_for_current_user() |
| `workflow_runs` | `attempt` | obrigatório |
| `workflow_runs` | `(tabela)` | constraint workflow_runs_status_check check (status = any (array[ 'pending'::text, 'queued'::text, 'running'::text, 'paused'::text, 'completed'::text, 'failed'::text, 'cancelled'::text ])) |
| `stakeholders` | `id` | PK; default gen_random_uuid() |
| `stakeholders` | `company_id` | FK → companies.id ON DELETE CASCADE |
| `stakeholders` | `full_name` | obrigatório |
| `stakeholders` | `seniority` | default 'unknown' |
| `stakeholders` | `confidence_score` | default 50 |
| `stakeholders` | `source` | default 'manual' |
| `stakeholders` | `tags` | default '{}' |
| `stakeholders` | `raw_data` | default '{}'::jsonb |
| `stakeholders` | `created_at` | default now() |
| `stakeholders` | `updated_at` | default now() |
| `stakeholders` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `stakeholders` | `organization_id` | default public.default_org_for_current_user() |
| `profiles` | `id` | PK; FK → users.id ON DELETE CASCADE |
| `profiles` | `skin` | default 'gold' |
| `profiles` | `created_at` | default now() |
| `profiles` | `updated_at` | default now() |
| `profiles` | `notification_prefs` | default '{"email_notifs": |
| `profiles` | `onboarding_completed` | default false |
| `notifications` | `id` | PK; default gen_random_uuid() |
| `notifications` | `type` | default 'system' |
| `notifications` | `title` | obrigatório |
| `notifications` | `message` | obrigatório |
| `notifications` | `read` | default false |
| `notifications` | `metadata` | default '{}'::jsonb |
| `notifications` | `created_at` | default now() |
| `notifications` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `notifications` | `organization_id` | default public.default_org_for_current_user() |
| `notifications` | `(tabela)` | constraint notifications_type_check CHECK (type IN ('system', 'signal', 'scrape', 'enrichment', 'discovery', 'task_due')) |
| `intent_signals` | `id` | PK; default gen_random_uuid() |
| `intent_signals` | `company_id` | FK → companies.id ON DELETE CASCADE |
| `intent_signals` | `company_name` | obrigatório |
| `intent_signals` | `type` | default 'website_visit' |
| `intent_signals` | `signal` | obrigatório |
| `intent_signals` | `strength` | default 'medium' |
| `intent_signals` | `metadata` | default '{}'::jsonb |
| `intent_signals` | `created_at` | default now() |
| `intent_signals` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `intent_signals` | `organization_id` | default public.default_org_for_current_user() |
| `intent_signals` | `(tabela)` | constraint intent_signals_type_check CHECK (type = ANY (ARRAY[ 'website_visit'::text, 'hiring'::text, 'funding'::text, 'tech_adoption'::text, 'content_engagement'::text, 'news'::text, 'layoffs'::text, 'exec_change'::text ])) |
| `campaigns` | `id` | PK; default gen_random_uuid() |
| `campaigns` | `name` | obrigatório |
| `campaigns` | `status` | default 'draft'::public.campaign_status |
| `campaigns` | `prospects` | default 0 |
| `campaigns` | `sent` | default 0 |
| `campaigns` | `opened` | default 0 |
| `campaigns` | `replied` | default 0 |
| `campaigns` | `meetings` | default 0 |
| `campaigns` | `sequence` | default '[]'::jsonb |
| `campaigns` | `created_at` | default now() |
| `campaigns` | `updated_at` | default now() |
| `campaigns` | `user_id` | default auth.uid(); FK → users.id ON DELETE CASCADE |
| `campaigns` | `organization_id` | default public.default_org_for_current_user() |
| `campaigns` | `failed` | default 0 |
| `campaigns` | `ab_test_enabled` | default false |
| `campaigns` | `ab_min_confidence` | default 0.95 |
| `campaigns` | `send_window_enabled` | default false |
| `campaigns` | `visibility` | default 'org' |
| `campaigns` | `ab_min_sample` | obrigatório |
| `campaigns` | `ab_winner_metric` | obrigatório |
| `campaigns` | `bounced` | obrigatório |
| `campaigns` | `send_window_days` | obrigatório |
| `campaigns` | `send_window_end` | obrigatório |
| `campaigns` | `send_window_start` | obrigatório |
| `agent_chat_messages` | `id` | PK; default gen_random_uuid() |
| `agent_chat_messages` | `user_id` | default auth.uid() |
| `agent_chat_messages` | `role` | obrigatório; CHECK role IN ('user', 'agent') |
| `agent_chat_messages` | `content` | obrigatório |
| `agent_chat_messages` | `created_at` | default now() |
| `agent_chat_messages` | `organization_id` | default public.default_org_for_current_user() |
| `organizations` | `id` | PK; default gen_random_uuid() |
| `organizations` | `name` | obrigatório |
| `organizations` | `slug` | obrigatório; único |
| `organizations` | `owner_id` | obrigatório |
| `organizations` | `created_at` | default now() |
| `organizations` | `updated_at` | default now() |
| `organizations` | `ip_allowlist_enabled` | default false |
| `organizations` | `mfa_required` | default false |
| `organizations` | `cnpj_auto_enrich_enabled` | default true |
| `organizations` | `plan_id` | FK → plans.id ON DELETE SET NULL |
| `organization_members` | `id` | PK; default gen_random_uuid() |
| `organization_members` | `organization_id` | obrigatório; FK → organizations.id ON DELETE CASCADE |
| `organization_members` | `user_id` | obrigatório |
| `organization_members` | `role` | default 'viewer'::public.app_role |
| `organization_members` | `created_at` | default now() |
| `organization_members` | `scim_active` | obrigatório |
| `organization_members` | `(tabela)` | UNIQUE (organization_id, user_id) |
| `organization_invites` | `id` | PK; default gen_random_uuid() |
| `organization_invites` | `organization_id` | obrigatório; FK → organizations.id ON DELETE CASCADE |
| `organization_invites` | `token` | único; default encode(gen_random_bytes(24) |
| `organization_invites` | `role` | default 'viewer'::public.app_role |
| `organization_invites` | `created_by` | obrigatório |
| `organization_invites` | `expires_at` | default (now() |
| `organization_invites` | `revoked` | default false |
| `organization_invites` | `created_at` | default now() |
| `audit_logs` | `id` | PK; default gen_random_uuid() |
| `audit_logs` | `organization_id` | FK → organizations.id |
| `audit_logs` | `user_id` | FK → users.id |
| `audit_logs` | `action` | obrigatório |
| `audit_logs` | `table_name` | obrigatório |
| `audit_logs` | `record_id` | obrigatório |
| `audit_logs` | `created_at` | default now() |
| `deal_stages` | `id` | PK; default gen_random_uuid() |
| `deal_stages` | `user_id` | default auth.uid() |
| `deal_stages` | `name` | obrigatório |
| `deal_stages` | `color` | default '#D4A520' |
| `deal_stages` | `position` | default 0 |
| `deal_stages` | `probability` | default 0; CHECK probability >= 0 AND probability <= 100 |
| `deal_stages` | `type` | default 'open'; CHECK type IN ('open','won','lost') |
| `deal_stages` | `created_at` | default now() |
| `deal_stages` | `updated_at` | default now() |
| `deal_stages` | `organization_id` | default public.default_org_for_current_user() |
| `deals` | `id` | PK; default gen_random_uuid() |
| `deals` | `user_id` | default auth.uid() |
| `deals` | `stage_id` | obrigatório; FK → deal_stages.id ON DELETE RESTRICT |
| `deals` | `title` | obrigatório |
| `deals` | `value` | default 0 |
| `deals` | `currency` | default 'BRL' |
| `deals` | `company_id` | FK → companies.id ON DELETE SET NULL |
| `deals` | `stakeholder_id` | FK → stakeholders.id ON DELETE SET NULL |
| `deals` | `priority` | default 'medium'; CHECK priority IN ('low','medium','high') |
| `deals` | `tags` | default '{}' |
| `deals` | `position` | default 0 |
| `deals` | `created_at` | default now() |
| `deals` | `updated_at` | default now() |
| `deals` | `organization_id` | default public.default_org_for_current_user() |
| `deals` | `version` | default 1 |
| `deals` | `lost_reason_id` | FK → deal_lost_reasons.id ON DELETE SET NULL |
| `deal_activities` | `id` | PK; default gen_random_uuid() |
| `deal_activities` | `user_id` | default auth.uid() |
| `deal_activities` | `deal_id` | obrigatório; FK → deals.id ON DELETE CASCADE |
| `deal_activities` | `type` | default 'note'; CHECK type IN ('note','call','email','meeting','stage_change','system') |
| `deal_activities` | `title` | obrigatório |
| `deal_activities` | `metadata` | default '{}'::jsonb |
| `deal_activities` | `created_at` | default now() |
| `deal_activities` | `organization_id` | default public.default_org_for_current_user() |
| `deal_activities` | `(tabela)` | constraint deal_activities_type_check CHECK (type = ANY (ARRAY['note','call','email','meeting','stage_change','system','linkedin'])) |
| `deal_tasks` | `id` | PK; default gen_random_uuid() |
| `deal_tasks` | `user_id` | default auth.uid() |
| `deal_tasks` | `deal_id` | FK → deals.id ON DELETE CASCADE |
| `deal_tasks` | `title` | obrigatório |
| `deal_tasks` | `reminded` | default false |
| `deal_tasks` | `completed` | default false |
| `deal_tasks` | `priority` | default 'medium'; CHECK priority IN ('low','medium','high') |
| `deal_tasks` | `created_at` | default now() |
| `deal_tasks` | `updated_at` | default now() |
| `deal_tasks` | `organization_id` | default public.default_org_for_current_user() |
| `deal_tasks` | `assigned_to` | FK → users.id on delete set null |
| `deal_tasks` | `recurrence` | obrigatório |
| `api_keys` | `id` | PK; default gen_random_uuid() |
| `api_keys` | `user_id` | default auth.uid() |
| `api_keys` | `name` | obrigatório |
| `api_keys` | `prefix` | obrigatório |
| `api_keys` | `key_hash` | obrigatório; único |
| `api_keys` | `scopes` | default ARRAY['read'] |
| `api_keys` | `active` | default true |
| `api_keys` | `created_at` | default now() |
| `api_keys` | `organization_id` | default public.default_org_for_current_user() |
| `api_keys` | `interna` | default false |
| `webhooks` | `id` | PK; default gen_random_uuid() |
| `webhooks` | `user_id` | default auth.uid() |
| `webhooks` | `name` | obrigatório |
| `webhooks` | `url` | obrigatório |
| `webhooks` | `secret` | default encode(gen_random_bytes(24) |
| `webhooks` | `events` | default '{}' |
| `webhooks` | `active` | default true |
| `webhooks` | `total_sent` | default 0 |
| `webhooks` | `total_failed` | default 0 |
| `webhooks` | `created_at` | default now() |
| `webhooks` | `updated_at` | default now() |
| `webhooks` | `organization_id` | default public.default_org_for_current_user() |
| `webhooks` | `contract_version` | default 'v1' |
| `webhook_deliveries` | `id` | PK; default gen_random_uuid() |
| `webhook_deliveries` | `user_id` | obrigatório |
| `webhook_deliveries` | `webhook_id` | obrigatório; FK → webhooks.id ON DELETE CASCADE |
| `webhook_deliveries` | `event` | obrigatório |
| `webhook_deliveries` | `payload` | obrigatório |
| `webhook_deliveries` | `status` | default 'pending'; CHECK status IN ('pending','success','failed','retrying') |
| `webhook_deliveries` | `attempts` | default 0 |
| `webhook_deliveries` | `created_at` | default now() |
| `webhook_deliveries` | `organization_id` | default public.default_org_for_current_user() |
| `webhook_deliveries` | `(tabela)` | constraint webhook_deliveries_status_check CHECK (status IN ('pending', 'sending', 'success', 'failed', 'retrying')) |
| `campaign_recipients` | `id` | PK; default gen_random_uuid() |
| `campaign_recipients` | `organization_id` | default public.default_org_for_current_user() |
| `campaign_recipients` | `user_id` | default auth.uid() |
| `campaign_recipients` | `campaign_id` | obrigatório; FK → campaigns.id ON DELETE CASCADE |
| `campaign_recipients` | `stakeholder_id` | FK → stakeholders.id ON DELETE SET NULL |
| `campaign_recipients` | `company_id` | FK → companies.id ON DELETE SET NULL |
| `campaign_recipients` | `email` | obrigatório |
| `campaign_recipients` | `status` | default 'pending' |
| `campaign_recipients` | `open_count` | default 0 |
| `campaign_recipients` | `click_count` | default 0 |
| `campaign_recipients` | `created_at` | default now() |
| `campaign_recipients` | `updated_at` | default now() |
| `campaign_recipients` | `current_step` | default 0 |
| `campaign_recipients` | `next_action_at` | obrigatório |
| `campaign_recipients` | `(tabela)` | constraint campaign_recipients_status_check CHECK (status IN ('pending','queued','sent','failed','bounced','unsubscribed','replied')) |
| `campaign_events` | `id` | PK; default gen_random_uuid() |
| `campaign_events` | `organization_id` | obrigatório |
| `campaign_events` | `campaign_id` | obrigatório; FK → campaigns.id ON DELETE CASCADE |
| `campaign_events` | `recipient_id` | obrigatório; FK → campaign_recipients.id ON DELETE CASCADE |
| `campaign_events` | `event_type` | obrigatório; CHECK event_type IN ('open','click','bounce','unsubscribe','reply','sent') |
| `campaign_events` | `metadata` | default '{}'::jsonb |
| `campaign_events` | `occurred_at` | default now() |
| `email_accounts` | `id` | PK; default gen_random_uuid() |
| `email_accounts` | `organization_id` | default public.default_org_for_current_user() |
| `email_accounts` | `user_id` | default auth.uid() |
| `email_accounts` | `provider` | obrigatório; CHECK provider IN ('gmail','outlook') |
| `email_accounts` | `email` | obrigatório |
| `email_accounts` | `active` | default true |
| `email_accounts` | `created_at` | default now() |
| `email_accounts` | `updated_at` | default now() |
| `email_accounts` | `scope_type` | default 'user' |
| `email_accounts` | `reconnect_attempts` | default 0 |
| `email_accounts` | `reconnect_base_delay_seconds` | obrigatório |
| `email_accounts` | `reconnect_max_attempts` | obrigatório |
| `email_accounts` | `reconnect_required` | obrigatório |
| `campaign_messages` | `id` | PK; default gen_random_uuid() |
| `campaign_messages` | `organization_id` | default public.default_org_for_current_user() |
| `campaign_messages` | `user_id` | default auth.uid() |
| `campaign_messages` | `campaign_id` | obrigatório; FK → campaigns.id ON DELETE CASCADE |
| `campaign_messages` | `recipient_id` | obrigatório; FK → campaign_recipients.id ON DELETE CASCADE |
| `campaign_messages` | `email_account_id` | FK → email_accounts.id ON DELETE SET NULL |
| `campaign_messages` | `step_index` | default 0 |
| `campaign_messages` | `sent_at` | default now() |
| `campaign_messages` | `created_at` | default now() |
| `campaign_messages` | `channel` | default 'email' |
| `campaign_messages` | `message_log_id` | FK → message_logs.id on delete set null |
| `campaign_replies` | `id` | PK; default gen_random_uuid() |
| `campaign_replies` | `organization_id` | obrigatório |
| `campaign_replies` | `campaign_id` | obrigatório; FK → campaigns.id ON DELETE CASCADE |
| `campaign_replies` | `recipient_id` | obrigatório; FK → campaign_recipients.id ON DELETE CASCADE |
| `campaign_replies` | `message_id` | FK → campaign_messages.id ON DELETE SET NULL |
| `campaign_replies` | `email_account_id` | FK → email_accounts.id ON DELETE SET NULL |
| `campaign_replies` | `provider` | obrigatório |
| `campaign_replies` | `provider_message_id` | obrigatório |
| `campaign_replies` | `received_at` | obrigatório |
| … +1174 linhas — lista completa em `context.json` | | |

## D. Automações no banco (triggers e funções — regras que rodam sozinhas)

| Trigger | Quando | Tabela | Executa | Condição |
|---|---|---|---|---|
| update_companies_updated_at | BEFORE UPDATE | `companies` | `update_updated_at_column` |  |
| update_scrape_jobs_updated_at | BEFORE UPDATE | `scrape_jobs` | `update_updated_at_column` |  |
| update_ipc_config_updated_at | BEFORE UPDATE | `ipc_config` | `update_updated_at_column` |  |
| update_workflows_updated_at | BEFORE UPDATE | `workflows` | `update_updated_at_column` |  |
| update_stakeholders_updated_at | BEFORE UPDATE | `stakeholders` | `update_updated_at_column` |  |
| on_auth_user_created | AFTER INSERT | `auth.users` | `handle_new_user` |  |
| update_profiles_updated_at | BEFORE UPDATE | `profiles` | `update_updated_at_column` |  |
| trg_notify_enrichment | AFTER UPDATE | `companies` | `notify_on_enrichment` |  |
| trg_notify_workflow_complete | AFTER UPDATE | `workflow_runs` | `notify_on_workflow_complete` |  |
| trg_validate_ipc_score | BEFORE INSERT OR UPDATE | `companies` | `validate_ipc_score` |  |
| trg_prevent_user_id_change_companies | BEFORE UPDATE | `companies` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_campaigns | BEFORE UPDATE | `campaigns` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_notifications | BEFORE UPDATE | `notifications` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_agent_chat | BEFORE UPDATE | `agent_chat_messages` | `prevent_user_id_change` |  |
| prevent_user_id_change_companies | BEFORE UPDATE | `companies` | `prevent_user_id_change` |  |
| prevent_user_id_change_campaigns | BEFORE UPDATE | `campaigns` | `prevent_user_id_change` |  |
| prevent_user_id_change_workflows | BEFORE UPDATE | `workflows` | `prevent_user_id_change` |  |
| prevent_user_id_change_workflow_runs | BEFORE UPDATE | `workflow_runs` | `prevent_user_id_change` |  |
| prevent_user_id_change_scrape_jobs | BEFORE UPDATE | `scrape_jobs` | `prevent_user_id_change` |  |
| prevent_user_id_change_scrape_results | BEFORE UPDATE | `scrape_results` | `prevent_user_id_change` |  |
| prevent_user_id_change_notifications | BEFORE UPDATE | `notifications` | `prevent_user_id_change` |  |
| prevent_user_id_change_ipc_config | BEFORE UPDATE | `ipc_config` | `prevent_user_id_change` |  |
| prevent_user_id_change_intent_signals | BEFORE UPDATE | `intent_signals` | `prevent_user_id_change` |  |
| prevent_user_id_change_stakeholders | BEFORE UPDATE | `stakeholders` | `prevent_user_id_change` |  |
| trg_companies_updated_at | BEFORE UPDATE | `companies` | `update_updated_at_column` |  |
| trg_campaigns_updated_at | BEFORE UPDATE | `campaigns` | `update_updated_at_column` |  |
| trg_workflows_updated_at | BEFORE UPDATE | `workflows` | `update_updated_at_column` |  |
| trg_scrape_jobs_updated_at | BEFORE UPDATE | `scrape_jobs` | `update_updated_at_column` |  |
| trg_ipc_config_updated_at | BEFORE UPDATE | `ipc_config` | `update_updated_at_column` |  |
| trg_stakeholders_updated_at | BEFORE UPDATE | `stakeholders` | `update_updated_at_column` |  |
| trg_workflows_prevent_uid_change | BEFORE UPDATE | `workflows` | `prevent_user_id_change` |  |
| trg_scrape_jobs_prevent_uid_change | BEFORE UPDATE | `scrape_jobs` | `prevent_user_id_change` |  |
| trg_stakeholders_prevent_uid_change | BEFORE UPDATE | `stakeholders` | `prevent_user_id_change` |  |
| trg_companies_enrichment_notify | AFTER UPDATE | `companies` | `notify_on_enrichment` |  |
| trg_workflow_runs_notify | AFTER UPDATE | `workflow_runs` | `notify_on_workflow_complete` |  |
| on_organization_created | AFTER INSERT | `organizations` | `handle_new_organization` |  |
| update_organizations_updated_at | BEFORE UPDATE | `organizations` | `update_updated_at_column` |  |
| audit_companies | AFTER INSERT OR UPDATE OR DELETE | `companies` | `log_audit_event` |  |
| audit_campaigns | AFTER INSERT OR UPDATE OR DELETE | `campaigns` | `log_audit_event` |  |
| audit_workflows | AFTER INSERT OR UPDATE OR DELETE | `workflows` | `log_audit_event` |  |
| trg_deal_stages_updated | BEFORE UPDATE | `deal_stages` | `update_updated_at_column` |  |
| trg_deals_updated | BEFORE UPDATE | `deals` | `update_updated_at_column` |  |
| trg_deal_tasks_updated | BEFORE UPDATE | `deal_tasks` | `update_updated_at_column` |  |
| trg_audit_deals | AFTER INSERT OR UPDATE OR DELETE | `deals` | `log_audit_event` |  |
| trg_deal_stage_change | AFTER UPDATE | `deals` | `log_deal_stage_change` |  |
| trg_webhooks_updated | BEFORE UPDATE | `webhooks` | `update_updated_at_column` |  |
| trg_wh_companies | AFTER INSERT OR UPDATE OR DELETE | `companies` | `enqueue_webhook_event` |  |
| trg_wh_deals | AFTER INSERT OR UPDATE OR DELETE | `deals` | `enqueue_webhook_event` |  |
| trg_wh_stakeholders | AFTER INSERT OR UPDATE OR DELETE | `stakeholders` | `enqueue_webhook_event` |  |
| trg_campaign_recipients_updated | BEFORE UPDATE | `campaign_recipients` | `update_updated_at_column` |  |
| trg_email_accounts_updated | BEFORE UPDATE | `email_accounts` | `update_updated_at_column` |  |
| trg_audit_organization_members | AFTER INSERT OR UPDATE OR DELETE | `organization_members` | `log_audit_event` |  |
| trg_audit_email_accounts | AFTER INSERT OR UPDATE OR DELETE | `email_accounts` | `log_audit_event` |  |
| trg_org_violation_alert_settings_updated_at | BEFORE UPDATE | `org_violation_alert_settings` | `update_updated_at_column` |  |
| trigger_ponto_registros_updated_at | BEFORE UPDATE | `ponto_registros` | `handle_updated_at` |  |
| trigger_ponto_ajustes_updated_at | BEFORE UPDATE | `ponto_ajustes` | `handle_updated_at` |  |
| trigger_ponto_configuracoes_updated_at | BEFORE UPDATE | `ponto_configuracoes` | `handle_updated_at` |  |
| increment_companies_version | BEFORE UPDATE | `companies` | `increment_version` |  |
| increment_deals_version | BEFORE UPDATE | `deals` | `increment_version` |  |
| update_feature_flags_updated_at | BEFORE UPDATE | `feature_flags` | `update_updated_at_column` |  |
| tr_companies_version | BEFORE UPDATE | `companies` | `increment_version` |  |
| tr_deals_version | BEFORE UPDATE | `deals` | `increment_version` |  |
| update_email_suppressions_updated_at | BEFORE UPDATE | `email_suppressions` | `update_updated_at_column` |  |
| normalize_email_suppressions | BEFORE INSERT OR UPDATE | `email_suppressions` | `normalize_suppression_email` |  |
| sync_suppression_on_recipient_status | AFTER UPDATE OF STATUS | `campaign_recipients` | `sync_suppression_from_recipient` |  |
| update_automation_alerts_updated_at | BEFORE UPDATE | `automation_alerts` | `update_updated_at_column` |  |
| trg_scrape_queue_updated_at | BEFORE UPDATE | `scrape_queue` | `update_updated_at_column` |  |
| trg_partition_policies_updated_at | BEFORE UPDATE | `partition_policies` | `update_updated_at_column` |  |
| trg_validate_dlq_alert_settings | BEFORE INSERT OR UPDATE | `dlq_alert_settings` | `validate_dlq_alert_settings` |  |
| trg_validate_api_latency_alert_settings | BEFORE INSERT OR UPDATE | `api_latency_alert_settings` | `validate_api_latency_alert_settings` |  |
| trg_audit_scrape_jobs | AFTER INSERT OR UPDATE OR DELETE | `scrape_jobs` | `log_audit_event` |  |
| trg_audit_workflow_runs | AFTER INSERT OR UPDATE OR DELETE | `workflow_runs` | `log_audit_event` |  |
| trg_lusha_dm_hist_updated | BEFORE UPDATE | `lusha_dm_search_history` | `update_updated_at_column` |  |
| trg_oracle_rate_limits_updated_at | BEFORE UPDATE | `oracle_rate_limits` | `update_updated_at_column` |  |
| trg_cb_settings_touch | BEFORE UPDATE | `circuit_breaker_alert_settings` | `circuit_breaker_settings_touch` |  |
| scrape_jobs_set_config_hash_trg | BEFORE INSERT OR UPDATE OF CONFIG | `scrape_jobs` | `scrape_jobs_set_config_hash` |  |
| org_scrape_rate_limits_updated_at | BEFORE UPDATE | `org_scrape_rate_limits` | `update_updated_at_column` |  |
| validate_company_rating_trg | BEFORE INSERT OR UPDATE | `companies` | `validate_company_rating` |  |
| org_proxies_updated_at | BEFORE UPDATE | `org_proxies` | `update_updated_at_column` |  |
| trg_places_api_usage_updated_at | BEFORE UPDATE | `places_api_usage` | `update_updated_at_column` |  |
| trg_web_scrape_queue_updated_at | BEFORE UPDATE | `web_scrape_queue` | `update_updated_at_column` |  |
| trg_ig_queue_updated_at | BEFORE UPDATE | `instagram_scrape_queue` | `update_updated_at_column` |  |
| trg_reaper_alert_settings_updated_at | BEFORE UPDATE | `reaper_alert_settings` | `update_updated_at_column` |  |
| update_sla_alert_settings_updated_at | BEFORE UPDATE | `sla_alert_settings` | `update_updated_at_column` |  |
| trg_cnpj_enrich_queue_updated | BEFORE UPDATE | `cnpj_enrich_queue` | `update_updated_at_column` |  |
| update_queue_sla_defaults_updated_at | BEFORE UPDATE | `queue_sla_defaults` | `update_updated_at_column` |  |
| trg_log_queue_sla_change | AFTER INSERT OR UPDATE | `queue_sla_defaults` | `log_queue_sla_change` |  |
| trg_api_rate_limits_updated_at | BEFORE UPDATE | `api_rate_limits` | `update_updated_at_column` |  |
| trg_lead_scores_updated | BEFORE UPDATE | `lead_scores` | `update_updated_at_column` |  |
| trg_dashboard_layouts_updated | BEFORE UPDATE | `dashboard_layouts` | `update_updated_at_column` |  |
| trg_deal_predictions_updated | BEFORE UPDATE | `deal_predictions` | `update_updated_at_column` |  |
| trg_scheduled_reports_updated | BEFORE UPDATE | `scheduled_reports` | `update_updated_at_column` |  |
| trg_role_permissions_updated | BEFORE UPDATE | `role_permissions` | `update_updated_at_column` |  |
| trg_seed_role_permissions | AFTER INSERT | `organizations` | `seed_role_permissions` |  |
| trg_deal_lost_reasons_updated | BEFORE UPDATE | `deal_lost_reasons` | `update_updated_at_column` |  |
| trg_sales_goals_updated | BEFORE UPDATE | `sales_goals` | `update_updated_at_column` |  |
| trg_satisfaction_surveys_updated | BEFORE UPDATE | `satisfaction_surveys` | `update_updated_at_column` |  |
| trg_email_templates_updated | BEFORE UPDATE | `email_templates` | `update_updated_at_column` |  |
| trg_incidents_updated | BEFORE UPDATE | `incidents` | `update_updated_at_column` |  |
| trg_next_best_actions_updated | BEFORE UPDATE | `next_best_actions` | `update_updated_at_column` |  |
| trg_warmup_profiles_updated | BEFORE UPDATE | `warmup_profiles` | `update_updated_at_column` |  |
| trg_campaign_warmup_state_updated | BEFORE UPDATE | `campaign_warmup_state` | `update_updated_at_column` |  |
| trg_workflow_run_events_no_update | BEFORE UPDATE | `workflow_run_events` | `prevent_workflow_run_events_update` |  |
| trg_lc_updated_at | BEFORE UPDATE | `lusha_contacts` | `update_updated_at_column` |  |
| trg_lss_updated_at | BEFORE UPDATE | `lusha_search_sessions` | `update_updated_at_column` |  |
| update_auth_rate_limits_updated_at | BEFORE UPDATE | `auth_rate_limits` | `update_updated_at_column` |  |
| trg_audit_api_keys | AFTER INSERT OR UPDATE OR DELETE | `api_keys` | `log_audit_event_safe` |  |
| trg_audit_role_permissions | AFTER INSERT OR UPDATE OR DELETE | `role_permissions` | `log_audit_event_safe` |  |
| trg_audit_stakeholders | AFTER INSERT OR UPDATE OR DELETE | `stakeholders` | `log_audit_event_safe` |  |
| trg_audit_scheduled_reports | AFTER INSERT OR UPDATE OR DELETE | `scheduled_reports` | `log_audit_event_safe` |  |
| trg_audit_deal_lost_reasons | AFTER INSERT OR UPDATE OR DELETE | `deal_lost_reasons` | `log_audit_event_safe` |  |
| trg_api_org_rate_limits_updated_at | BEFORE UPDATE | `api_org_rate_limits` | `update_updated_at_column` |  |
| trg_deals_set_closed_at | BEFORE UPDATE OF STAGE_ID | `deals` | `set_deal_closed_at` |  |
| trg_deals_set_closed_at_insert | BEFORE INSERT | `deals` | `set_deal_closed_at_insert` |  |
| trg_deals_a_valida_transicao_etapa | BEFORE UPDATE OF STAGE_ID | `deals` | `validate_deal_stage_transition` |  |
| trg_deals_b_exige_motivo_perda_insert | BEFORE INSERT | `deals` | `require_lost_reason_on_loss` |  |
| trg_audit_user_roles | AFTER INSERT OR UPDATE OR DELETE | `user_roles` | `log_audit_event_safe` |  |
| trg_audit_ip_allowlist | AFTER INSERT OR UPDATE OR DELETE | `ip_allowlist` | `log_audit_event_safe` |  |
| trg_audit_organizations | AFTER INSERT OR UPDATE OR DELETE | `organizations` | `log_audit_event_safe` |  |
| trg_soft_delete_admin_companies | BEFORE INSERT OR UPDATE OF DELETED_AT | `companies` | `enforce_soft_delete_admin_only` |  |
| trg_soft_delete_admin_deals | BEFORE INSERT OR UPDATE OF DELETED_AT | `deals` | `enforce_soft_delete_admin_only` |  |
| trg_soft_delete_admin_campaigns | BEFORE INSERT OR UPDATE OF DELETED_AT | `campaigns` | `enforce_soft_delete_admin_only` |  |
| trg_soft_delete_admin_workflows | BEFORE INSERT OR UPDATE OF DELETED_AT | `workflows` | `enforce_soft_delete_admin_only` |  |
| trg_companies_propaga_soft_delete | AFTER UPDATE OF DELETED_AT | `companies` | `propaga_soft_delete_stakeholders` | `OLD.deleted_at IS DISTINCT FROM NEW.deleted_at` |
| trg_stakeholders_herda_soft_delete | BEFORE INSERT | `stakeholders` | `herda_soft_delete_da_empresa` |  |
| trg_ipc_config_unico_ativo | BEFORE INSERT OR UPDATE OF IS_ACTIVE | `ipc_config` | `ipc_config_unico_ativo` |  |
| trg_org_credit_budgets_updated_at | BEFORE UPDATE | `org_credit_budgets` | `update_updated_at_column` |  |
| trg_audit_org_credit_budgets | AFTER INSERT OR UPDATE OR DELETE | `org_credit_budgets` | `log_audit_event_safe` |  |
| trg_account_deletion_requests_updated_at | BEFORE UPDATE | `account_deletion_requests` | `update_updated_at_column` |  |
| trg_audit_account_deletion_requests | AFTER INSERT OR UPDATE OR DELETE | `account_deletion_requests` | `log_audit_event_safe` |  |
| trg_incidents_is_public_admin | BEFORE INSERT OR UPDATE OF IS_PUBLIC | `incidents` | `enforce_incident_public_admin` |  |
| trg_org_function_rate_limits_updated_at | BEFORE UPDATE | `org_function_rate_limits` | `update_updated_at_column` |  |
| trg_wh_scrape_jobs | AFTER UPDATE OF STATUS | `scrape_jobs` | `trg_scrape_job_webhook` |  |
| trg_wh_workflow_runs | AFTER UPDATE OF STATUS | `workflow_runs` | `trg_workflow_run_webhook` |  |
| trg_campaigns_status_transicao | BEFORE UPDATE OF STATUS | `campaigns` | `campaigns_status_transicao_valida` |  |
| trg_audit_lusha_contacts | AFTER INSERT OR UPDATE OR DELETE | `lusha_contacts` | `auditar_contato_lusha` |  |
| trg_lc_calcula_taxa | AFTER INSERT OR UPDATE OF ENRICHMENT_STATUS OR DELETE | `lusha_contacts` | `atualiza_taxa_da_sessao_do_contato` |  |
| trg_companies_ciclo_de_vida_default | BEFORE INSERT | `companies` | `trg_companies_ciclo_de_vida` |  |
| trg_companies_score_ciclo_de_vida | AFTER UPDATE OF IPC_SCORE | `companies` | `trg_companies_score_ciclo_de_vida` | `OLD.ipc_score IS DISTINCT FROM NEW.ipc_score` |
| trg_companies_reuniao_campanha | AFTER UPDATE OF LIFECYCLE_STAGE | `companies` | `trg_reuniao_campanha` |  |
| trg_mirror_origins_updated_at | BEFORE UPDATE | `mirror_origins` | `tg_mirror_set_updated_at` |  |
| trg_mirror_suppliers_updated_at | BEFORE UPDATE | `mirror_suppliers` | `tg_mirror_set_updated_at` |  |
| trg_mirror_carriers_updated_at | BEFORE UPDATE | `mirror_carriers` | `tg_mirror_set_updated_at` |  |
| trg_mirror_contacts_updated_at | BEFORE UPDATE | `mirror_contacts` | `tg_mirror_set_updated_at` |  |
| trg_mirror_employees_updated_at | BEFORE UPDATE | `mirror_employees` | `tg_mirror_set_updated_at` |  |
| garante_org_existente_no_log | BEFORE INSERT | `audit_logs` | `garante_org_existente_no_log` |  |
| audit_logs_append_only | BEFORE UPDATE OR DELETE | `audit_logs` | `audit_logs_append_only` |  |
| trg_enrichment_provider_pricing_updated | BEFORE UPDATE | `enrichment_provider_pricing` | `update_updated_at_column` |  |
| trg_message_channels_updated | BEFORE UPDATE | `message_channels` | `update_updated_at_column` |  |
| trg_bi_embed_tokens_updated_at | BEFORE UPDATE | `bi_embed_tokens` | `update_updated_at_column` |  |
| trg_campaigns_prevent_uid_change | BEFORE UPDATE | `campaigns` | `prevent_user_id_change` |  |
| trg_companies_prevent_uid_change | BEFORE UPDATE | `companies` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_intent_signals | BEFORE UPDATE | `intent_signals` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_ipc_config | BEFORE UPDATE | `ipc_config` | `prevent_user_id_change` |  |
| trg_notifications_prevent_uid_change | BEFORE UPDATE | `notifications` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_scrape_jobs | BEFORE UPDATE | `scrape_jobs` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_scrape_results | BEFORE UPDATE | `scrape_results` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_stakeholders | BEFORE UPDATE | `stakeholders` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_workflow_runs | BEFORE UPDATE | `workflow_runs` | `prevent_user_id_change` |  |
| trg_prevent_user_id_change_workflows | BEFORE UPDATE | `workflows` | `prevent_user_id_change` |  |
| trg_companies_validate_ipc | BEFORE INSERT OR UPDATE | `companies` | `validate_ipc_score` |  |
| trg_profiles_updated_at | BEFORE UPDATE | `profiles` | `update_updated_at_column` |  |
| tr_update_auth_rate_limits_updated_at | BEFORE UPDATE | `auth_rate_limits` | `update_updated_at_column` |  |
| trg_deals_b_exige_motivo_perda | BEFORE UPDATE OF STAGE_ID | `deals` | `require_lost_reason_on_loss` |  |
| trg_audit_organization_invites | AFTER INSERT OR UPDATE OR DELETE | `organization_invites` | `log_audit_event_safe` |  |
| trg_organization_invites_normaliza_email | BEFORE INSERT OR UPDATE OF EMAIL | `organization_invites` | `normaliza_email_do_convite` |  |
| trg_dtc_links_updated | BEFORE UPDATE | `deal_task_calendar_links` | `update_updated_at_column` |  |
| trg_public_api_event_stream_espelhar | AFTER INSERT | `audit_logs` | `public_api_event_stream_espelhar` |  |
| trg_plans_updated_at | BEFORE UPDATE | `plans` | `update_updated_at_column` |  |
| guard_api_key_interna | BEFORE INSERT OR UPDATE | `api_keys` | `guard_api_key_interna` |  |
| marcar_log_de_chave_interna | BEFORE INSERT | `api_request_logs` | `marcar_log_de_chave_interna` |  |
| trg_organizations_dono_so_pela_rotina | BEFORE UPDATE | `organizations` | `guard_dono_da_organizacao` | `old.owner_id is distinct from new.owner_id` |

Erros lançados por funções SQL (`RAISE EXCEPTION` = regra de negócio no banco):

| Função | Mensagem | Origem |
|---|---|---|
| `validate_ipc_score` | ipc_score must be between 0 and 100, got % | `supabase/migrations/20260403184048_3c59e2f7-1cf4-45f9-8c02-cd5b6bddadee.sql` |
| `enqueue_scrape_task` | Não autenticado | `supabase/migrations/20260712184225_7a9e67f2-f6a7-4329-8476-0981fdab6bfb.sql` |
| `enqueue_scrape_task` | Acesso negado à organização | `supabase/migrations/20260712184225_7a9e67f2-f6a7-4329-8476-0981fdab6bfb.sql` |
| `complete_scrape_task` | Somente o worker do sistema pode concluir tarefas | `supabase/migrations/20260712184225_7a9e67f2-f6a7-4329-8476-0981fdab6bfb.sql` |
| `replay_dead_letter` | Não autenticado | `supabase/migrations/20260712184225_7a9e67f2-f6a7-4329-8476-0981fdab6bfb.sql` |
| `replay_dead_letter` | Item não encontrado | `supabase/migrations/20260712184225_7a9e67f2-f6a7-4329-8476-0981fdab6bfb.sql` |
| `replay_dead_letter` | Acesso negado à organização | `supabase/migrations/20260712184225_7a9e67f2-f6a7-4329-8476-0981fdab6bfb.sql` |
| `replay_dead_letter` | Item já reprocessado | `supabase/migrations/20260712184225_7a9e67f2-f6a7-4329-8476-0981fdab6bfb.sql` |
| `defer_scrape_task` | Somente o worker do sistema pode adiar tarefas | `supabase/migrations/20260712192136_d1537905-fe42-44d1-895b-0575288af134.sql` |
| `defer_scrape_task` | Tarefa não encontrada | `supabase/migrations/20260712192136_d1537905-fe42-44d1-895b-0575288af134.sql` |
| `validate_dlq_alert_settings` | pending_critical deve ser >= 1 | `supabase/migrations/20260712195625_958a9a6c-29bf-4cb9-9188-cb2258d8656c.sql` |
| `validate_dlq_alert_settings` | consecutive deve estar entre 1 e 24 | `supabase/migrations/20260712195625_958a9a6c-29bf-4cb9-9188-cb2258d8656c.sql` |
| `validate_dlq_alert_settings` | cooldown_hours deve estar entre 1 e 168 | `supabase/migrations/20260712195625_958a9a6c-29bf-4cb9-9188-cb2258d8656c.sql` |
| `validate_api_latency_alert_settings` | p95_critical_ms deve ser >= 1 | `supabase/migrations/20260712220855_4ed03020-3c5a-4753-b895-59fc25ee7447.sql` |
| `validate_api_latency_alert_settings` | consecutive deve estar entre 1 e 24 | `supabase/migrations/20260712220855_4ed03020-3c5a-4753-b895-59fc25ee7447.sql` |
| `validate_api_latency_alert_settings` | cooldown_hours deve estar entre 1 e 168 | `supabase/migrations/20260712220855_4ed03020-3c5a-4753-b895-59fc25ee7447.sql` |
| `check_oracle_rate_limit` | organization_id é obrigatório | `supabase/migrations/20260715170326_8df3cb34-aee7-4980-903a-e98875f35c75.sql` |
| `validate_company_rating` | rating must be between 0 and 5, got % | `supabase/migrations/20260721164832_429da0f9-d40e-4b2e-868f-e93baeea477a.sql` |
| `validate_company_rating` | review_count must be >= 0, got % | `supabase/migrations/20260721164832_429da0f9-d40e-4b2e-868f-e93baeea477a.sql` |
| `record_places_api_call` | params inválidos | `supabase/migrations/20260721173318_793c82ac-697e-441f-8ec6-774c564bcad5.sql` |
| `complete_web_scrape_task` | Somente o worker do sistema pode concluir tarefas | `supabase/migrations/20260721223228_9f320c24-b3f3-4067-9e70-b9924824f7c9.sql` |
| `fail_web_scrape_task` | Somente o worker do sistema pode falhar tarefas | `supabase/migrations/20260721223228_9f320c24-b3f3-4067-9e70-b9924824f7c9.sql` |
| `fail_web_scrape_task` | Tarefa não encontrada | `supabase/migrations/20260721223228_9f320c24-b3f3-4067-9e70-b9924824f7c9.sql` |
| `defer_web_scrape_task` | Somente o worker do sistema pode adiar tarefas | `supabase/migrations/20260721223228_9f320c24-b3f3-4067-9e70-b9924824f7c9.sql` |
| `fail_scrape_task` | Somente o worker do sistema pode falhar tarefas | `supabase/migrations/20260723134607_c87d89db-1d71-4e34-a4a1-e25d9aab0e75.sql` |
| `fail_scrape_task` | Tarefa não encontrada | `supabase/migrations/20260723134607_c87d89db-1d71-4e34-a4a1-e25d9aab0e75.sql` |
| `claim_scrape_tasks` | Somente o worker do sistema pode reservar tarefas | `supabase/migrations/20260726154832_c0dc9709-892f-472b-ad37-30beedd48605.sql` |
| `claim_web_scrape_tasks` | Somente o worker do sistema pode reservar tarefas | `supabase/migrations/20260726154832_c0dc9709-892f-472b-ad37-30beedd48605.sql` |
| `claim_instagram_tasks` | Somente o worker do sistema pode reservar tarefas do Instagram | `supabase/migrations/20260726154832_c0dc9709-892f-472b-ad37-30beedd48605.sql` |
| `sla_autotune_blocked_streaks` | forbidden | `supabase/migrations/20260726160244_761f8ad7-97f4-42a1-a5b2-56668e573d89.sql` |
| `check_api_key_rate_limit` | api_key_id é obrigatório | `supabase/migrations/20261121120000_api_key_rate_limit.sql` |
| `refresh_deal_prediction` | deal % nao encontrado | `supabase/migrations/20261121193000_lead_scores_dashboard_layouts_deal_predictions_changelog.sql` |
| `prune_qa_reaper_runs` | Acesso negado: requer papel de administrador | `supabase/migrations/20261121210000_retencao_cron_runs_e_qa_reaper.sql` |
| `prune_qa_reaper_runs` | retencao invalida: % (minimo 1 dia) | `supabase/migrations/20261121210000_retencao_cron_runs_e_qa_reaper.sql` |
| `prune_scheduled_report_runs` | prune_scheduled_report_runs: admin only | `supabase/migrations/20261121230000_scheduled_reports_bulk_imports_role_permissions.sql` |
| `seed_default_lost_reasons` | org_id obrigatorio | `supabase/migrations/20261122160000_deal_lost_reasons.sql` |
| `seed_default_lost_reasons` | sem permissao na organizacao | `supabase/migrations/20261122160000_deal_lost_reasons.sql` |
| `mark_email_template_used` | template inexistente ou sem permissao | `supabase/migrations/20261122200000_email_templates.sql` |
| `duplicate_email_template` | template inexistente | `supabase/migrations/20261122200000_email_templates.sql` |
| `duplicate_email_template` | sem permissao na organizacao | `supabase/migrations/20261122200000_email_templates.sql` |
| `list_dsar_requests` | nao autenticado | `supabase/migrations/20261122250000_dsar_lgpd.sql` |
| `list_dsar_requests` | apenas admin da organizacao pode listar pedidos de titular | `supabase/migrations/20261122250000_dsar_lgpd.sql` |
| `dsar_sla_alerts` | nao autenticado | `supabase/migrations/20261122250000_dsar_lgpd.sql` |
| `dsar_sla_alerts` | apenas admin da organizacao pode consultar SLA de pedidos | `supabase/migrations/20261122250000_dsar_lgpd.sql` |
| `pii_scan` | nao autenticado | `supabase/migrations/20261122260000_dlp_pii_masking.sql` |
| `pii_scan` | apenas admin da organizacao pode varrer PII | `supabase/migrations/20261122260000_dlp_pii_masking.sql` |
| `list_pii_rules` | nao autenticado | `supabase/migrations/20261122260000_dlp_pii_masking.sql` |
| `list_pii_rules` | apenas admin da organizacao pode listar regras de PII | `supabase/migrations/20261122260000_dlp_pii_masking.sql` |
| `refresh_next_best_actions` | nao autenticado | `supabase/migrations/20261122270000_next_best_action.sql` |
| `refresh_next_best_actions` | usuario nao pertence a organizacao | `supabase/migrations/20261122270000_next_best_action.sql` |
| `list_next_best_actions` | nao autenticado | `supabase/migrations/20261122270000_next_best_action.sql` |
| `list_next_best_actions` | usuario nao pertence a organizacao | `supabase/migrations/20261122270000_next_best_action.sql` |
| `dismiss_next_best_action` | nao autenticado | `supabase/migrations/20261122270000_next_best_action.sql` |
| `dismiss_next_best_action` | sugestao nao encontrada | `supabase/migrations/20261122270000_next_best_action.sql` |
| `dismiss_next_best_action` | usuario nao pertence a organizacao | `supabase/migrations/20261122270000_next_best_action.sql` |
| `decide_ab_winner` | Acesso negado a campanha | `supabase/migrations/20261122310000_c14_ab_significance.sql` |
| `company_analytics_summary` | org_id obrigatorio | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `company_analytics_summary` | sem permissao na organizacao | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `company_growth_trend` | org_id obrigatorio | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `company_growth_trend` | sem permissao na organizacao | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `company_ipc_distribution` | org_id obrigatorio | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `company_ipc_distribution` | sem permissao na organizacao | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `company_source_distribution` | org_id obrigatorio | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `company_source_distribution` | sem permissao na organizacao | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `company_sector_distribution` | org_id obrigatorio | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `company_sector_distribution` | sem permissao na organizacao | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `get_warmup_slot` | campaign % nao pertence a organizacao % | `supabase/migrations/20261124020000_c13_warmup_throttling.sql` |
| `claim_workflow_run` | worker_id obrigatorio | `supabase/migrations/20261124030000_d18_durable_workflow_execution.sql` |
| `complete_workflow_step` | run % nao existe | `supabase/migrations/20261124030000_d18_durable_workflow_execution.sql` |
| `fail_workflow_step` | run % nao existe | `supabase/migrations/20261124030000_d18_durable_workflow_execution.sql` |
| `finish_workflow_run` | run % nao existe | `supabase/migrations/20261124030000_d18_durable_workflow_execution.sql` |
| `fn_lux_save_enriched_contact` | organization_id é obrigatório | `supabase/migrations/20261124070000_baseline_drift_schema_logico.sql` |
| `fn_lux_save_enriched_contact` | linkedin_url não pode ser vazia | `supabase/migrations/20261124070000_baseline_drift_schema_logico.sql` |
| `fn_lux_save_enriched_contact` | full_name é obrigatório | `supabase/migrations/20261124070000_baseline_drift_schema_logico.sql` |
| `check_auth_rate_limit` | identifier obrigatorio | `supabase/migrations/20261126050000_contagem_atomica_de_login.sql` |
| `count_audit_logs` | nao autenticado | `supabase/migrations/20261126230000_auditoria_leitores_actor_id_e_trilha.sql` |
| `count_audit_logs` | apenas admin da organizacao pode contar audit log | `supabase/migrations/20261126230000_auditoria_leitores_actor_id_e_trilha.sql` |
| `audit_log_facets` | nao autenticado | `supabase/migrations/20261126230000_auditoria_leitores_actor_id_e_trilha.sql` |
| `audit_log_facets` | apenas admin da organizacao pode listar facets | `supabase/migrations/20261126230000_auditoria_leitores_actor_id_e_trilha.sql` |
| `read_audit_logs_safe` | nao autenticado | `supabase/migrations/20261126230000_auditoria_leitores_actor_id_e_trilha.sql` |
| `read_audit_logs_safe` | apenas admin da organizacao pode ler audit log mascarado | `supabase/migrations/20261126230000_auditoria_leitores_actor_id_e_trilha.sql` |
| `get_hubspot_api_key` | Nao autenticado | `supabase/migrations/20261126250000_chave_hubspot_sem_exposicao_anon.sql` |
| `get_hubspot_api_key` | Somente administradores da organizacao leem a chave do HubSpot | `supabase/migrations/20261126250000_chave_hubspot_sem_exposicao_anon.sql` |
| `validate_deal_stage_transition` | negocio fechado (%) nao volta para etapa aberta (%) | `supabase/migrations/20261128220000_deals_transicao_etapa_valida.sql` |
| `validate_deal_stage_transition` | nao e possivel trocar diretamente entre ganho e perdido (% -> %) | `supabase/migrations/20261128220000_deals_transicao_etapa_valida.sql` |
| `require_lost_reason_on_loss` | escolha o motivo da perda para mover o negocio para uma etapa de perda | `supabase/migrations/20261128230000_deals_motivo_perda_obrigatorio.sql` |
| `require_lost_reason_on_loss` | motivo da perda % nao pertence a organizacao do negocio | `supabase/migrations/20261128230000_deals_motivo_perda_obrigatorio.sql` |
| `record_org_violation` | violacao de organizacao so pode ser registrada por usuario autenticado | `supabase/migrations/20261130003000_record_org_violation.sql` |
| `submit_survey_response` | token_invalido | `supabase/migrations/20261202052000_survey_token_validade_tentativas.sql` |
| `submit_survey_response` | token_expirado | `supabase/migrations/20261202052000_survey_token_validade_tentativas.sql` |
| `submit_survey_response` | token_esgotado | `supabase/migrations/20261202052000_survey_token_validade_tentativas.sql` |
| `submit_survey_response` | pesquisa_inativa | `supabase/migrations/20261202052000_survey_token_validade_tentativas.sql` |
| `submit_survey_response` | nota_fora_da_escala | `supabase/migrations/20261202052000_survey_token_validade_tentativas.sql` |
| `record_campaign_event` | Recipient not found | `supabase/migrations/20261202052100_abertura_unica_campanha.sql` |
| `lixeira_exige_admin` | nao autenticado | `supabase/migrations/20261202060900_lixeira_acesso_admin.sql` |
| `lixeira_exige_admin` | tabela sem lixeira: % | `supabase/migrations/20261202060900_lixeira_acesso_admin.sql` |
| `lixeira_exige_admin` | organizacao nao informada | `supabase/migrations/20261202060900_lixeira_acesso_admin.sql` |
| `lixeira_exige_admin` | apenas admin da organizacao acessa a lixeira | `supabase/migrations/20261202060900_lixeira_acesso_admin.sql` |
| `lixeira_listar` | coluna de rotulo invalida para %: % | `supabase/migrations/20261202060900_lixeira_acesso_admin.sql` |
| `check_org_credit_budget` | organizacao obrigatoria para verificar teto de credito | `supabase/migrations/20261202080000_teto_gasto_credito_por_organizacao.sql` |
| `org_credit_budget_status` | nao autenticado | `supabase/migrations/20261202080000_teto_gasto_credito_por_organizacao.sql` |
| `org_credit_budget_status` | apenas admin da organizacao pode consultar teto de credito | `supabase/migrations/20261202080000_teto_gasto_credito_por_organizacao.sql` |
| `request_account_deletion` | nao autenticado | `supabase/migrations/20261202084000_direito_eliminacao_conta.sql` |
| `request_account_deletion` | confirmacao invalida: digite exatamente EXCLUIR MINHA CONTA | `supabase/migrations/20261202084000_direito_eliminacao_conta.sql` |
| `request_account_deletion` | conta sem e-mail valido: fale com o encarregado de dados | `supabase/migrations/20261202084000_direito_eliminacao_conta.sql` |
| `request_account_deletion` | ja existe um pedido de eliminacao em andamento para esta conta | `supabase/migrations/20261202084000_direito_eliminacao_conta.sql` |
| `cancel_account_deletion` | nao autenticado | `supabase/migrations/20261202084000_direito_eliminacao_conta.sql` |
| `my_account_deletion_request` | nao autenticado | `supabase/migrations/20261202084000_direito_eliminacao_conta.sql` |
| `enforce_incident_public_admin` | Apenas admin da organizacao pode divulgar um incidente na pagina publica de status | `supabase/migrations/20261202090000_status_page_incidente_publico.sql` |
| `check_org_function_rate_limit` | check_org_function_rate_limit: argumentos obrigatorios ausentes | `supabase/migrations/20261202132100_limite_requisicoes_funcoes_pagas.sql` |
| `check_org_function_rate_limit` | check_org_function_rate_limit: scope_kind invalido: % | `supabase/migrations/20261202132100_limite_requisicoes_funcoes_pagas.sql` |
| `prune_db_health_snapshots` | Acesso negado: requer papel de administrador | `supabase/migrations/20261203150100_retencao_snapshots_saude_e_circuit_breaker.sql` |
| `prune_db_health_snapshots` | retencao invalida: % (minimo 1 dia) | `supabase/migrations/20261203150100_retencao_snapshots_saude_e_circuit_breaker.sql` |
| `prune_circuit_breaker_snapshots` | Acesso negado: requer papel de administrador | `supabase/migrations/20261203150100_retencao_snapshots_saude_e_circuit_breaker.sql` |
| `prune_circuit_breaker_snapshots` | retencao invalida: % (minimo 1 dia) | `supabase/migrations/20261203150100_retencao_snapshots_saude_e_circuit_breaker.sql` |
| `read_client_error_summary` | sem sessao | `supabase/migrations/20261205170000_leitor_erros_cliente.sql` |
| `read_client_error_summary` | apenas admin da organizacao pode ler os erros do cliente | `supabase/migrations/20261205170000_leitor_erros_cliente.sql` |
| `my_deletion_dsar_status` | sem sessao | `supabase/migrations/20261205171000_titular_ve_andamento_dsar.sql` |
| `campaigns_status_transicao_valida` | transicao_invalida: campanha em % nao pode ir para %. Para disparar de novo, duplique a campanha. | `supabase/migrations/20261205180500_campaigns_transicao_status.sql` |
| `sistema_saude_atual` | Acesso negado | `supabase/migrations/20261207140000_leitura_de_saude_do_sistema.sql` |
| `sistema_saude_atual` | Acesso negado | `supabase/migrations/20261207140000_leitura_de_saude_do_sistema.sql` |
| `purge_dead_letter` | Proibido: purge_dead_letter requer vinculo com organizacao ou service_role | `supabase/migrations/20261212010000_purge_dead_letter_escopo_org.sql` |
| `assert_service_or_admin` | Proibido: requer service_role ou papel admin (login=%, jwt.role=%, uid=%) | `supabase/migrations/20261212050000_guard_service_or_admin_efetivo.sql` |
| `create_default_deal_stages` | Acesso negado: só é permitido criar etapas para o próprio usuário | `supabase/migrations/20261212100000_etapas_do_funil_sem_duplicata.sql` |
| `create_default_deal_stages` | Organização não encontrada para o usuário % | `supabase/migrations/20261212100000_etapas_do_funil_sem_duplicata.sql` |
| `guard_soft_delete_apenas_admin` | somente admin pode restaurar ou alterar a exclusao de um registro na lixeira (tabela %) | `supabase/migrations/20261212140000_soft_delete_apenas_admin.sql` |
| `get_dashboard_stats` | Acesso negado a organizacao | `supabase/migrations/20261212160000_dashboard_stats_fuso_moeda_qualificado.sql` |
| `refresh_org_scores` | Proibido: refresh_org_scores exige vinculo com a organizacao ou service_role | `supabase/migrations/20261212200000_refresh_org_scores_no_alcance_da_ui.sql` |
| `audit_logs_append_only` | audit_logs e append-only: % nao e permitido (acao=%, id=%) | `supabase/migrations/20261213140000_audit_logs_append_only.sql` |
| `org_mfa_policy` | nao autenticado | `supabase/migrations/20261213180000_org_mfa_obrigatorio_h3.sql` |
| `lead_score_features` | Proibido: lead_score_features exige vinculo com a organizacao | `supabase/migrations/20261213200000_lead_score_modelo_treinado_i2.sql` |
| `lead_score_amostra` | Proibido: lead_score_amostra exige vinculo com a organizacao | `supabase/migrations/20261213200000_lead_score_modelo_treinado_i2.sql` |
| `lead_score_modelo_ativo` | Proibido: lead_score_modelo_ativo exige vinculo com a organizacao | `supabase/migrations/20261213200000_lead_score_modelo_treinado_i2.sql` |
| `lead_score_com_modelo` | Proibido: lead_score_com_modelo exige vinculo com a organizacao | `supabase/migrations/20261213200000_lead_score_modelo_treinado_i2.sql` |
| `refresh_lead_score` | stakeholder % nao encontrado | `supabase/migrations/20261213200000_lead_score_modelo_treinado_i2.sql` |
| `message_channel_passphrase` | secret MESSAGE_SECRET_KEY ausente ou curto no vault | `supabase/migrations/20261214210000_mensageria_multicanal_g9.sql` |
| `audit_stream_passphrase` | nenhum secret de cifra disponivel no vault (AUDIT_STREAM_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY) | `supabase/migrations/20261214230000_audit_log_siem_stream.sql` |
| `audit_stream_set_active` | stream inexistente | `supabase/migrations/20261214230000_audit_log_siem_stream.sql` |
| `audit_stream_set_active` | apenas admin altera stream de auditoria | `supabase/migrations/20261214230000_audit_log_siem_stream.sql` |
| `audit_stream_fetch` | stream de auditoria e exclusivo de service_role | `supabase/migrations/20261214230000_audit_log_siem_stream.sql` |
| `audit_stream_fetch` | stream inexistente | `supabase/migrations/20261214230000_audit_log_siem_stream.sql` |
| `audit_stream_commit` | stream de auditoria e exclusivo de service_role | `supabase/migrations/20261214230000_audit_log_siem_stream.sql` |
| `audit_stream_commit` | status invalido: % | `supabase/migrations/20261214230000_audit_log_siem_stream.sql` |
| `audit_stream_commit` | stream inexistente | `supabase/migrations/20261214230000_audit_log_siem_stream.sql` |
| `audit_stream_secret` | segredo do stream e exclusivo de service_role | `supabase/migrations/20261214230000_audit_log_siem_stream.sql` |
| `anexar_auditoria` | anexar_auditoria: tabela public.% nao existe | `supabase/migrations/20261216030000_auditoria_tabelas_negocio_r16.sql` |
| `anexar_auditoria` | anexar_auditoria: public.% nao tem coluna id uuid; audit_logs.record_id e uuid NOT NULL | `supabase/migrations/20261216030000_auditoria_tabelas_negocio_r16.sql` |
| `org_cnpj_auto_enrich` | nao autenticado | `supabase/migrations/20261217010000_org_cnpj_auto_enrich_a114.sql` |
| `org_cnpj_auto_enrich` | sem acesso a esta organizacao | `supabase/migrations/20261217010000_org_cnpj_auto_enrich_a114.sql` |
| `admin_listar_papeis_globais` | nao autenticado | `supabase/migrations/20261217020000_papeis_globais_e_novidades_a112.sql` |
| `admin_listar_papeis_globais` | somente administrador da plataforma | `supabase/migrations/20261217020000_papeis_globais_e_novidades_a112.sql` |
| `dashboard_sparklines` | nao autenticado | `supabase/migrations/20261217030000_serie_real_do_painel_a088.sql` |
| `dashboard_sparklines` | sem acesso a esta organizacao | `supabase/migrations/20261217030000_serie_real_do_painel_a088.sql` |
| `get_sector_summary` | Acesso negado à organização | `supabase/migrations/20261217080000_get_sector_summary_por_organizacao_em_producao.sql` |
| `replay_dead_letter_batch` | Acesso negado à organização | `supabase/migrations/20261217180000_drenar_fila_de_erros_no_desastre_a161.sql` |
| `replay_instagram_dead_letter_batch` | Somente administradores da organização podem reprocessar a fila morta | `supabase/migrations/20261217180000_drenar_fila_de_erros_no_desastre_a161.sql` |
| `erase_subject_data` | apenas admin da organizacao pode apagar dados de titular | `supabase/migrations/20261217190000_eliminacao_de_conta_executa_no_vencimento_a157.sql` |
| `erase_subject_data` | email do titular invalido | `supabase/migrations/20261217190000_eliminacao_de_conta_executa_no_vencimento_a157.sql` |
| `enforce_soft_delete_admin_only` | Sem permissao para excluir registros de % nesta organizacao | `supabase/migrations/20261217210000_matriz_de_permissoes_valendo_no_banco_a008.sql` |
| `enforce_soft_delete_admin_only` | Somente administrador da organizacao pode restaurar registros de % | `supabase/migrations/20261217210000_matriz_de_permissoes_valendo_no_banco_a008.sql` |
| `accept_org_invite` | Não autenticado | `supabase/migrations/20261217230300_convite_vale_so_para_o_email_convidado_a005.sql` |
| `accept_org_invite` | Convite inválido | `supabase/migrations/20261217230300_convite_vale_so_para_o_email_convidado_a005.sql` |
| `accept_org_invite` | Convite revogado | `supabase/migrations/20261217230300_convite_vale_so_para_o_email_convidado_a005.sql` |
| `accept_org_invite` | Convite já utilizado | `supabase/migrations/20261217230300_convite_vale_so_para_o_email_convidado_a005.sql` |
| `accept_org_invite` | Convite expirado | `supabase/migrations/20261217230300_convite_vale_so_para_o_email_convidado_a005.sql` |
| `accept_org_invite` | Convite antigo, sem e-mail: peça um convite novo ao administrador | `supabase/migrations/20261217230300_convite_vale_so_para_o_email_convidado_a005.sql` |
| `accept_org_invite` | Este convite foi enviado para outro e-mail | `supabase/migrations/20261217230300_convite_vale_so_para_o_email_convidado_a005.sql` |
| `exposicao_de_visitante` | Somente administrador da plataforma pode ver a exposicao de visitante | `supabase/migrations/20261217230500_visitante_sem_leitura_em_public_a016.sql` |
| `admin_mfa_policy` | nao autenticado | `supabase/migrations/20261217230600_vinculo_desprovisionado_nao_conta_a015.sql` |
| `assert_service_or_platform_admin` | Proibido: requer service_role ou administrador da plataforma (login=%, uid=%) | `supabase/migrations/20261217230700_funcao_privilegiada_revalida_organizacao_a011.sql` |
| `log_automation_event` | organization_id é obrigatório | `supabase/migrations/20261217230800_trava_central_sem_fail_open_a014.sql` |
| `log_automation_event` | Acesso negado à organização | `supabase/migrations/20261217230800_trava_central_sem_fail_open_a014.sql` |
| `prevent_workflow_run_events_update` | workflow_run_events e append-only: UPDATE nao permitido (run %) | `supabase/migrations/20261217231300_search_path_fixo_em_toda_funcao_a045.sql` |
| `registrar_tentativa_login` | email obrigatorio | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `run_readonly_query` | run_readonly_query: consulta vazia | `supabase/migrations/20261227134004_consulta_mcp_com_papel_de_leitura_sem_cofre_nem_auth_a001.sql` |
| `run_readonly_query` | run_readonly_query: apenas SELECT e WITH sao aceitos | `supabase/migrations/20261227134004_consulta_mcp_com_papel_de_leitura_sem_cofre_nem_auth_a001.sql` |
| `run_readonly_query` | run_readonly_query: comando de escrita ou DDL nao permitido | `supabase/migrations/20261227134004_consulta_mcp_com_papel_de_leitura_sem_cofre_nem_auth_a001.sql` |
| `run_readonly_query` | run_readonly_query: leitura de cofre, autenticacao ou credencial nao permitida | `supabase/migrations/20261227134004_consulta_mcp_com_papel_de_leitura_sem_cofre_nem_auth_a001.sql` |
| `run_readonly_query` | run_readonly_query: apenas uma instrucao por chamada | `supabase/migrations/20261227134004_consulta_mcp_com_papel_de_leitura_sem_cofre_nem_auth_a001.sql` |
| `message_channel_secret` | sem permissao para usar a credencial deste canal | `supabase/migrations/20261227134004_consulta_mcp_com_papel_de_leitura_sem_cofre_nem_auth_a001.sql` |
| `guard_api_key_interna` | chave interna so pode ser marcada pelo servidor | `supabase/migrations/20261227134011_trafego_de_teste_fora_do_consumo_da_api_e149.sql` |
| `guard_api_key_interna` | chave interna so pode ser alterada pelo servidor | `supabase/migrations/20261227134011_trafego_de_teste_fora_do_consumo_da_api_e149.sql` |
| `prevent_user_id_change` | Changing user_id is not allowed | `supabase/migrations/20261227134014_carteira_com_campanhas_e_dono_so_pela_rotina_e031.sql` |
| `contar_registros_do_membro` | sem sessao | `supabase/migrations/20261227134014_carteira_com_campanhas_e_dono_so_pela_rotina_e031.sql` |
| `contar_registros_do_membro` | somente admin da organizacao pode contar registros de um membro | `supabase/migrations/20261227134014_carteira_com_campanhas_e_dono_so_pela_rotina_e031.sql` |
| `guard_dono_da_organizacao` | o dono da organizacao so muda pela rotina transferir_propriedade | `supabase/migrations/20261227134014_carteira_com_campanhas_e_dono_so_pela_rotina_e031.sql` |
| `exigir_aal2_admin` | segundo fator obrigatorio para administradores | `supabase/migrations/20261227140011_segundo_fator_nas_demais_escritas_admin_e011.sql` |
| `exige_empresa` | registro sem empresa em % | `supabase/migrations/20261227140520_empresa_obrigatoria_nos_registros_novos_e022.sql` |
| `registrar_exportacao` | sem acesso a esta empresa | `supabase/migrations/20261227140700_registra_quem_exportou_planilha_e177.sql` |
| `indicadores_360_lux` | chave invalida para indicadores-360 | `supabase/migrations/20261231210000_porta_indicadores_360_lux.sql` |
| `read_login_attempts` | sem sessao | `supabase/volta/20261227134018_pagina_do_historico_de_login_e193.volta.sql` |
| `read_login_attempts` | apenas admin da organizacao pode ler tentativas de login | `supabase/volta/20261227134018_pagina_do_historico_de_login_e193.volta.sql` |
| `admin_apagar_novidade` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_apagar_novidade` | somente administrador da plataforma | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_apagar_novidade` | novidade inexistente | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_conceder_papel_global` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_conceder_papel_global` | somente administrador da plataforma | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_conceder_papel_global` | usuario inexistente | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_revogar_papel_global` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_revogar_papel_global` | somente administrador da plataforma | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_revogar_papel_global` | nao e possivel revogar o proprio papel de administrador | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_revogar_papel_global` | a plataforma ficaria sem administrador | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_salvar_novidade` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_salvar_novidade` | somente administrador da plataforma | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `admin_salvar_novidade` | slug e titulo sao obrigatorios | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_retry_advisory` | not authenticated | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_retry_advisory` | advisory not found | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_retry_advisory` | advisory already applied | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_retry_advisory` | advisory dismissed | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_retry_advisory` | forbidden | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_retry_advisory` | forbidden | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_sla_recommendation` | forbidden: admin role required | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_sla_recommendation` | invalid queue_kind: % | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_sla_recommendation` | no recommendation available for queue % | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `apply_sla_recommendation` | insufficient sample for queue % | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `audit_stream_delete` | apenas admin remove stream de auditoria | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `audit_stream_save` | nome do stream e obrigatorio | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `audit_stream_save` | endpoint precisa ser uma URL http(s) | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `audit_stream_save` | endpoint precisa usar https (http apenas para localhost) | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `audit_stream_save` | formato invalido: % | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `audit_stream_save` | usuario sem organizacao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `audit_stream_save` | apenas admin cria stream de auditoria | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `audit_stream_save` | stream inexistente | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `audit_stream_save` | apenas admin altera stream de auditoria | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `create_dsar_request` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `create_dsar_request` | apenas admin da organizacao pode registrar pedido de titular | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `dismiss_retry_advisory` | not authenticated | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `dismiss_retry_advisory` | advisory not found | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `dismiss_retry_advisory` | advisory already dismissed | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `dismiss_retry_advisory` | advisory already applied | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `dismiss_retry_advisory` | forbidden | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `dismiss_retry_advisory` | forbidden | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `excluir_workspace` | sem sessao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `excluir_workspace` | workspace nao encontrado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `excluir_workspace` | somente o dono do workspace pode excluir | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `excluir_workspace` | para excluir, digite o nome exato do workspace | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `export_audit_logs` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `export_audit_logs` | apenas admin da organizacao pode exportar audit log | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `export_subject_data` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `export_subject_data` | apenas admin da organizacao pode exportar dados de titular | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `export_subject_data` | email do titular invalido | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `fulfill_dsar_request` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `fulfill_dsar_request` | apenas admin da organizacao pode atender pedido de titular | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `fulfill_dsar_request` | pedido nao encontrado nesta organizacao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `generate_scim_token` | permission_denied | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `message_channel_save` | canal invalido: % | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `message_channel_save` | nome e identificador da conta sao obrigatorios | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `message_channel_save` | usuario sem organizacao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `message_channel_save` | apenas manager/admin cadastra canal | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `message_channel_save` | token do provedor e obrigatorio na criacao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `message_channel_save` | canal inexistente | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `message_channel_save` | apenas manager/admin altera canal | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `reatribuir_registros` | sem sessao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `reatribuir_registros` | somente admin da organizacao pode reatribuir registros | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `reatribuir_registros` | origem e destino sao o mesmo usuario | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `reatribuir_registros` | o destino precisa ser membro da organizacao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `reatribuir_registros` | a origem nao e membro nem tem registros na organizacao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `replay_web_dead_letter_batch` | Somente administradores da organização podem reprocessar a fila morta | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `reset_circuit_breaker` | service_name é obrigatório | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `reset_circuit_breaker` | Circuit breaker não encontrado: % | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `rollback_retry_advisory` | not authenticated | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `rollback_retry_advisory` | advisory not found | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `rollback_retry_advisory` | advisory not applied | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `rollback_retry_advisory` | advisory already rolled back | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `rollback_retry_advisory` | only org-scoped advisories can be rolled back | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `rollback_retry_advisory` | forbidden | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `rollback_retry_advisory` | no previous policy stored | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_org_cnpj_auto_enrich` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_org_cnpj_auto_enrich` | somente administrador da organizacao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_org_cnpj_auto_enrich` | organizacao inexistente | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_org_credit_budget` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_org_credit_budget` | apenas admin da organizacao pode definir teto de credito | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_org_credit_budget` | provedor sem teto suportado: % | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_org_credit_budget` | teto de credito nao pode ser negativo | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_org_mfa_required` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_org_mfa_required` | somente administrador da organizacao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_pii_rule` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_pii_rule` | apenas admin da organizacao pode alterar regras de PII | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_places_api_new_flag` | not authenticated | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_places_api_new_flag` | forbidden | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_require_admin_mfa_flag` | nao autenticado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `set_require_admin_mfa_flag` | apenas administrador da plataforma pode mudar a politica de MFA | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `transferir_propriedade` | sem sessao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `transferir_propriedade` | organizacao nao encontrada | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `transferir_propriedade` | somente o dono atual pode transferir a propriedade | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `transferir_propriedade` | o destino ja e o dono | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `transferir_propriedade` | o novo dono precisa ser membro da organizacao | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `treinar_lead_score_modelo` | Proibido: treinar_lead_score_modelo exige admin da organizacao ou service_role | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `treinar_lead_score_modelo` | Amostra insuficiente para treinar: % ganho(s) e % perdido(s); minimo de 5 de cada | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `treinar_lead_score_modelo` | Sinais sem variancia na amostra: modelo nao treinado | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `public_api_list` | recurso nao permitido na API publica: % | `supabase/volta/20261227140640_lista_da_api_publica_sem_itens_da_lixeira_e169.volta.sql` |
| `prune_cron_job_run_details` | Acesso negado: requer papel de administrador | `supabase/volta/20270102010000_limpezas_guardam_copia_e090.volta.sql` |
| `prune_cron_job_run_details` | retencao invalida: % (minimo 1 dia) | `supabase/volta/20270102010000_limpezas_guardam_copia_e090.volta.sql` |
| `prune_cron_job_run_details` | lote invalido: % (entre 1 e 200000) | `supabase/volta/20270102010000_limpezas_guardam_copia_e090.volta.sql` |

## E. Estados, máquinas de estado e transições

### E.1 Colunas de status no banco

| Tabela | Coluna | Valores permitidos (enum/CHECK) | Default |
|---|---|---|---|
| `companies` | `lifecycle_stage` | `churn`, `cliente`, `lead`, `mql`, `oportunidade`, `sql` |  |
| `companies` | `business_status` | **livre (sem enum/CHECK)** |  |
| `companies` | `funding_stage` | **livre (sem enum/CHECK)** |  |
| `scrape_jobs` | `status` | `pending`, `running`, `working`, `completed`, `failed`, `cancelled` | `pending` |
| `workflows` | `status` | `draft`, `active`, `paused`, `completed`, `failed`, `running`, `archived` | `draft` |
| `workflow_runs` | `status` | `cancelled`, `completed`, `failed`, `paused`, `pending`, `queued`, `running` | `pending` |
| `workflow_runs` | `current_step` | **livre (sem enum/CHECK)** |  |
| `workflow_runs` | `paused_step_index` | **livre (sem enum/CHECK)** |  |
| `campaigns` | `status` | `draft`, `active`, `paused`, `completed`, `archived` | `draft` |
| `webhook_deliveries` | `status` | `failed`, `pending`, `retrying`, `sending`, `success` | `pending` |
| `campaign_recipients` | `status` | `bounced`, `failed`, `pending`, `queued`, `replied`, `sent`, `unsubscribed` | `pending` |
| `campaign_recipients` | `current_step` | **livre (sem enum/CHECK)** | `0` |
| `campaign_recipients` | `last_step_error` | **livre (sem enum/CHECK)** |  |
| `campaign_recipients` | `personalized_step` | **livre (sem enum/CHECK)** |  |
| `campaign_messages` | `step_index` | **livre (sem enum/CHECK)** | `0` |
| `campaign_messages` | `delivery_status` | **livre (sem enum/CHECK)** |  |
| `email_sync_log` | `status` | `error`, `refresh_failed`, `skipped`, `success` |  |
| `health_checks` | `status` | `degraded`, `healthy`, `unhealthy` |  |
| `circuit_breakers` | `state` | `closed`, `half-open`, `open` | `closed` |
| `job_exports` | `status` | `completed`, `expired`, `failed`, `pending`, `processing`, `ready` | `pending` |
| `automation_steps` | `status` | `pending`, `running`, `completed`, `failed`, `cancelled` | `pending` |
| `scrape_queue` | `status` | `queued`, `processing`, `succeeded`, `dead` | `queued` |
| `automation_execution_logs` | `step_name` | **livre (sem enum/CHECK)** |  |
| `automation_execution_logs` | `step_index` | **livre (sem enum/CHECK)** |  |
| `automation_execution_logs` | `phase` | `cancel`, `claim`, `complete`, `dead_letter`, `execute`, `fail`, `retry` | `execute` |
| `automation_execution_logs` | `status` | `cancelled`, `dead`, `failed`, `retrying`, `started`, `succeeded` | `started` |
| `automation_execution_logs` | `http_status` | **livre (sem enum/CHECK)** |  |
| `lusha_dm_search_history` | `status` | `cancelled`, `done`, `failed`, `processing`, `queued` |  |
| `lusha_contacts` | `enrichment_status` | `bitrix_duplicate`, `crm_duplicate`, `duplicate`, `empty`, `enriched`, `enriching`, `error`, `error_auth`, `error_bitrix`, `error_other`, `error_rate_limit`, `not_found`, `pending`, `pending_enrichment`, `pushing_bitrix`, `pushing_crm`, `same_session_dedup`, `sent_to_bitrix`, `sent_to_crm` | `pending` |
| `lusha_contacts` | `email_validation_status` | `inexistente`, `invalido`, `valido` |  |
| `lusha_contacts` | `card_stage` | **livre (sem enum/CHECK)** |  |
| `lusha_search_sessions` | `status` | `cancelled`, `completed`, `error`, `running` | `running` |
| `circuit_breaker_snapshots` | `state` | `closed`, `half-open`, `open` |  |
| `circuit_breaker_alert_history` | `state` | `closed`, `half-open`, `open` |  |
| `vault_cookie_snapshots` | `health_status` | **livre (sem enum/CHECK)** |  |
| `web_scrape_queue` | `status` | `queued`, `processing`, `succeeded`, `failed`, `dead` | `queued` |
| `web_scrape_results` | `http_status` | **livre (sem enum/CHECK)** |  |
| `robots_cache` | `http_status` | **livre (sem enum/CHECK)** |  |
| `instagram_scrape_queue` | `status` | `dead`, `failed`, `queued`, `running`, `succeeded` | `queued` |
| `cnpj_enrich_cache` | `status` | `not_found`, `success` |  |
| `cnpj_enrich_queue` | `status` | `completed`, `failed`, `not_found`, `pending`, `processing` | `pending` |
| `apollo_search_cache` | `status` | `empty`, `hit` |  |
| `scheduled_report_runs` | `status` | `failed`, `pending`, `sent`, `skipped` | `pending` |
| `incidents` | `status` | `identified`, `investigating`, `monitoring`, `resolved` | `investigating` |
| `data_subject_requests` | `status` | `completed`, `pending`, `processing`, `rejected` | `pending` |
| `workflow_run_events` | `step_name` | **livre (sem enum/CHECK)** |  |
| `account_deletion_requests` | `status` | `cancelled`, `completed`, `pending` | `pending` |
| `company_lifecycle_history` | `from_stage` | **livre (sem enum/CHECK)** |  |
| `company_lifecycle_history` | `to_stage` | `churn`, `cliente`, `lead`, `mql`, `oportunidade`, `sql` |  |
| `mirror_origins` | `last_status` | `falha`, `ok`, `parcial` |  |
| `mirror_employees` | `status` | **livre (sem enum/CHECK)** |  |
| `enrichment_provider_runs` | `status` | `error`, `hit`, `miss`, `skipped` |  |
| `enrichment_provider_runs` | `http_status` | **livre (sem enum/CHECK)** |  |
| `message_logs` | `status` | `delivered`, `failed`, `queued`, `sending`, `sent` | `queued` |
| `audit_log_stream_deliveries` | `status` | `blocked`, `empty`, `failed`, `sent` |  |
| `audit_log_stream_deliveries` | `http_status` | **livre (sem enum/CHECK)** |  |
| `consent_records` | `status` | `concedido`, `revogado` |  |
| `consentimento_atual` | `status` | **livre (sem enum/CHECK)** |  |
| `v_extensions_audit` | `status` | **livre (sem enum/CHECK)** |  |
| `v_lux_enrichment_health` | `cnt_other_status` | **livre (sem enum/CHECK)** |  |

### E.2 Mapas de transição declarados no código

- **TRANSITIONS** (`src/lib/campaigns.ts`):
  ```ts
  draft: ["active"], paused: ["active"], active: ["paused", "completed"], completed: [],
  ```
- **workflowApi** (`src/lib/api/workflows.ts`):
  ```ts
  async list(): Promise<Workflow[]> { return callWorkflowApi("list"); }, async create(data: { name: string; description: string; steps: WorkflowStep[]; config: Record<string, unknown>; organization_id?: string }): Promise<Workflow> { // O engine roda com service_role e não tem auth.uid(): sem organization_id // explícito o INSERT viola o NOT NULL. Manda a org ativa do tenant. const organization_id = data.organization_id ?? getActiveOrgId() ?? undefined; return callWorkflowApi("create", { method: "POST", body: JSON.stringify({ ...data, organization_id }) }); }, async run(workflowId: string, options: { recalculate?: boolean } = {}): Promise<{ run_id: string; results: WorkflowRunResults }> { retu …
  ```

### E.3 Valores de status usados no código (escreve / compara / filtra)

| Campo | Valor | Uso | Onde |
|---|---|---|---|
| `tipo` | `LUX_ENVIAR_PERFIL` | compara, escreve | `extension/background.js`<br>`extension/popup.js` |
| `tipo` | `LUX_EXTRAIR_PERFIL` | compara, escreve | `extension/content.js`<br>`extension/popup.js` |
| `tipo` | `LUX_LER_CONFIG` | compara, escreve | `extension/background.js`<br>`extension/popup.js` |
| `tipo` | `LUX_SALVAR_CONFIG` | compara, escreve | `extension/background.js`<br>`extension/popup.js` |
| `tipo` | `admin` | compara, escreve | `supabase/functions/_shared/acesso-cron-ou-admin.ts`<br>`supabase/functions/instagram-worker-health/index.ts` |
| `tipo` | `call` | compara | `src/lib/attribution.ts`<br>`supabase/functions/_shared/conversation-intel-core.ts` |
| `tipo` | `consent` | compara, escreve | `src/components/lux/stakeholders/ContactHistory.tsx`<br>`src/lib/contactTimeline.ts` |
| `tipo` | `consent-gap` | compara, escreve | `src/lib/contactTimeline.ts` |
| `tipo` | `cron` | escreve | `supabase/functions/_shared/acesso-cron-ou-admin.ts` |
| `tipo` | `delay` | compara | `src/lib/campaigns.ts` |
| `tipo` | `email` | compara, escreve | `src/lib/attribution.ts`<br>`supabase/functions/_shared/conversation-intel-core.ts`<br>`supabase/functions/_shared/workflow-steps.ts`<br>`supabase/functions/email-writer-bulk/index.ts` |
| `tipo` | `empresa` | escreve | `extension/content.js` |
| `tipo` | `engagement` | escreve | `src/lib/companyTimeline.ts` |
| `tipo` | `exec_change` | escreve | `supabase/functions/_shared/news-signals.ts` |
| `tipo` | `filter` | compara | `supabase/functions/_shared/workflow-phases.ts` |
| `tipo` | `funding` | escreve | `supabase/functions/_shared/news-signals.ts` |
| `tipo` | `global` | escreve | `supabase/functions/instagram-worker-health/index.ts` |
| `tipo` | `hiring` | escreve | `supabase/functions/_shared/news-signals.ts` |
| `tipo` | `layoffs` | escreve | `supabase/functions/_shared/news-signals.ts` |
| `tipo` | `linkedin` | compara | `src/lib/attribution.ts` |
| `tipo` | `meeting` | compara | `src/lib/attribution.ts`<br>`supabase/functions/_shared/conversation-intel-core.ts` |
| `tipo` | `negado` | compara, escreve | `supabase/functions/_shared/acesso-cron-ou-admin.ts`<br>`supabase/functions/email-poll-replies/index.ts`<br>`supabase/functions/instagram-worker-health/index.ts`<br>`supabase/functions/vault-cookie-health/index.ts` |
| `tipo` | `news` | compara, escreve | `supabase/functions/_shared/news-signals.ts` |
| `tipo` | `notify` | escreve | `supabase/functions/_shared/workflow-steps.ts` |
| `tipo` | `open` | escreve | `src/lib/pipeline-funnel.ts` |
| `tipo` | `organizacao` | escreve | `supabase/functions/instagram-worker-health/index.ts` |
| `tipo` | `outreach` | escreve | `src/lib/companyTimeline.ts` |
| `tipo` | `perfil` | escreve | `extension/content.js` |
| `tipo` | `tag` | escreve | `supabase/functions/_shared/workflow-steps.ts` |
| `tipo` | `usuario` | compara, escreve | `supabase/functions/_shared/acesso-cron-ou-admin.ts`<br>`supabase/functions/email-poll-replies/index.ts` |
| `tipo` | `wait` | compara | `src/lib/campaigns.ts` |
| `tipo` | `webhook` | escreve | `supabase/functions/_shared/workflow-steps.ts` |
| `type` | `ADD_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `DISMISS_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `Image` | escreve | `supabase/functions/_shared/apify-fixtures.ts` |
| `type` | `REMOVE_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `Sidecar` | escreve | `supabase/functions/_shared/apify-fixtures.ts` |
| `type` | `UPDATE_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `User` | escreve | `supabase/functions/_shared/scim-core.ts` |
| `type` | `Video` | escreve | `supabase/functions/_shared/apify-fixtures.ts` |
| `type` | `action` | compara, escreve | `src/lib/demoData.ts`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `apiKey` | escreve | `supabase/functions/public-api/openapi.ts` |
| `type` | `array` | escreve | `supabase/functions/public-api/openapi.ts` |
| `type` | `automation` | escreve | `supabase/functions/workflow-engine/execucao.ts`<br>`supabase/functions/workflow-engine/index.ts` |
| `type` | `awards` | escreve | `src/components/lux/lusha/DecisionMakersGrid.tsx` |
| `type` | `call` | escreve, filtra | `src/components/lux/analytics/useAtribuicao.ts`<br>`src/lib/demoCompanyDetails.ts`<br>`src/lib/demoDealModelo.ts` |
| `type` | `certifications` | escreve | `src/components/lux/lusha/DecisionMakersGrid.test-d.ts`<br>`src/components/lux/lusha/DecisionMakersGrid.tsx` |
| `type` | `column` | escreve | `src/components/lux/deals/DealColumn.tsx` |
| `type` | `condition` | compara | `src/components/automation/WorkflowEditor.tsx`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `content_download` | escreve | `src/lib/demoData.ts` |
| `type` | `conversation_intel` | compara, escreve | `src/components/lux/deals/DealDetailDrawer.tsx`<br>`src/lib/demoDealModelo.ts` |
| `type` | `courses` | escreve | `src/components/lux/lusha/DecisionMakersGrid.tsx` |
| `type` | `deal` | compara, escreve | `src/components/lux/ActivityFeed.tsx`<br>`src/components/lux/deals/DealCard.tsx` |
| `type` | `discovery` | escreve | `src/lib/companyTimeline.ts`<br>`src/lib/contactTimeline.ts` |
| `type` | `email` | compara, escreve | `src/components/automation/WorkflowEditor.tsx`<br>`src/components/lux/CampaignsView.tsx`<br>`src/components/lux/campaigns/CampaignFormFields.tsx`<br>`src/components/lux/campaigns/EmailTemplatePicker.tsx`<br>`src/components/lux/workflows/WorkflowCard.tsx`<br>… +6 |
| `type` | `engagement` | compara, escreve | `src/lib/companyTimeline.ts`<br>`src/lib/contactTimeline.ts` |
| `type` | `enrich` | compara, escreve | `src/components/lux/WorkflowsView.tsx`<br>`src/components/lux/workflows/WorkflowCard.tsx`<br>`src/lib/demoData.ts`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `enrichment` | compara, escreve | `src/components/lux/ActivityFeed.tsx`<br>`src/lib/companyTimeline.ts`<br>`src/lib/demoData.ts` |
| `type` | `error` | escreve | `src/lib/demoData.ts` |
| `type` | `filter` | compara, escreve | `src/components/automation/WorkflowEditor.tsx`<br>`src/components/lux/WorkflowsView.tsx`<br>`src/components/lux/workflows/WorkflowCard.tsx`<br>`src/lib/demoData.ts`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `funding` | escreve | `src/lib/demoData.ts` |
| `type` | `image` | escreve | `supabase/functions/_shared/apify-fixtures.ts` |
| `type` | `input_audio` | escreve | `supabase/functions/conversation-intel/index.ts` |
| `type` | `integer` | escreve | `supabase/functions/public-api/openapi.ts` |
| `type` | `job_completed` | escreve | `src/pages/Monitoring.tsx`<br>`supabase/functions/workflow-engine/execucao.ts` |
| `type` | `job_failed` | escreve | `src/pages/Monitoring.tsx` |
| `type` | `job_posting` | escreve | `src/lib/demoData.ts` |
| `type` | `json_object` | escreve | `supabase/functions/web-scrape-extract/index.ts` |
| `type` | `linkedin` | escreve | `src/hooks/useNextBestActions.ts` |
| `type` | `lost` | compara, escreve | `src/components/lux/deals/DealDetailDrawer.tsx`<br>`src/lib/demoDeals.ts` |
| `type` | `meeting` | escreve | `src/lib/demoCompanyDetails.ts`<br>`src/lib/demoDealModelo.ts` |
| `type` | `mrkdwn` | escreve | `supabase/functions/webhook-dispatcher/payload-do-destino.ts` |
| `type` | `note` | escreve | `src/hooks/useDeals.ts`<br>`src/lib/demoDealModelo.ts`<br>`supabase/functions/_shared/rlsTableRegistry.ts` |
| `type` | `notify` | compara | `src/components/automation/WorkflowEditor.tsx`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `oauthbearertoken` | escreve | `supabase/functions/scim/index.ts` |
| `type` | `object` | escreve | `supabase/functions/public-api/openapi.ts` |
| `type` | `open` | escreve, filtra | `src/hooks/useDeals.ts`<br>`src/lib/demoDeals.ts`<br>`supabase/functions/_shared/crm-funil.ts` |
| `type` | `opt-out` | escreve | `src/lib/contactTimeline.ts` |
| `type` | `outreach` | compara, escreve | `src/lib/contactTimeline.ts` |
| `type` | `qualification` | escreve | `src/lib/companyTimeline.ts`<br>`src/lib/contactTimeline.ts` |
| `type` | `range` | compara, escreve | `src/components/lux/ICPConfigView.tsx`<br>`src/hooks/useICPConfig.ts` |
| `type` | `scrape` | compara, escreve | `src/components/automation/WorkflowEditor.tsx`<br>`src/components/lux/WorkflowsView.tsx`<br>`src/components/lux/workflows/WorkflowCard.tsx`<br>`src/hooks/useRealtimeScrapeJobs.ts`<br>`src/lib/api/workflows.ts`<br>… +3 |
| `type` | `search` | compara, escreve | `supabase/functions/_shared/workflow-phases.ts`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `section` | escreve | `supabase/functions/webhook-dispatcher/payload-do-destino.ts` |
| `type` | `segment` | compara, escreve | `supabase/functions/_shared/workflow-phases.ts`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `select` | compara, escreve | `src/components/lux/ICPConfigView.tsx`<br>`src/hooks/useICPConfig.ts` |
| `type` | `signal` | escreve | `src/lib/companyTimeline.ts`<br>`src/lib/demoData.ts`<br>`supabase/functions/lusha-search/index.ts`<br>`supabase/functions/org-violation-alerts/index.ts` |
| `type` | `social_engagement` | escreve | `src/lib/demoData.ts` |
| `type` | `source` | compara, escreve | `src/lib/demoData.ts`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `spring` | escreve | `src/components/lux/ActivityFeed.tsx`<br>`src/components/lux/AnalyticsView.tsx`<br>`src/components/lux/AppBreadcrumbs.tsx`<br>`src/components/lux/CompanyTable.tsx`<br>`src/components/lux/ConnectionStatus.tsx`<br>… +10 |
| `type` | `stage_change` | compara | `src/lib/contactTimeline.ts` |
| `type` | `string` | compara, escreve | `supabase/functions/_shared/hiker-client.ts`<br>`supabase/functions/_shared/leadcontact-client.ts`<br>`supabase/functions/_shared/workflow-steps.ts`<br>`supabase/functions/email-writer-bulk/index.ts`<br>`supabase/functions/public-api/openapi.ts` |
| `type` | `success` | escreve | `src/lib/demoData.ts` |
| `type` | `system` | escreve | `src/lib/demoData.ts`<br>`supabase/functions/_shared/crm-funil.ts`<br>`supabase/functions/dlq-alerts/index.ts`<br>`supabase/functions/pg-net-watchdog/index.ts`<br>`supabase/functions/reaper-alerts/index.ts`<br>… +2 |
| `type` | `tag` | compara | `src/components/automation/WorkflowEditor.tsx`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `tags` | compara, escreve | `src/components/lux/ICPConfigView.tsx`<br>`src/hooks/useICPConfig.ts` |
| `type` | `tech_adoption` | escreve, filtra | `supabase/functions/technographics-detect/index.ts` |
| `type` | `technology_change` | escreve | `src/lib/demoData.ts` |
| `type` | `text` | escreve | `src/lib/mcp/supabase.ts`<br>`src/lib/mcp/tools/get-company.ts`<br>`src/lib/mcp/tools/get-dashboard-stats.ts`<br>`src/lib/mcp/tools/list-companies.ts`<br>`src/lib/mcp/tools/list-decision-makers.ts`<br>… +4 |
| `type` | `totp` | escreve | `src/hooks/useMFA.ts` |
| `type` | `wait` | compara, escreve | `src/components/automation/WorkflowEditor.tsx`<br>`src/components/lux/CampaignsView.tsx`<br>`src/components/lux/campaigns/CampaignFormFields.tsx`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `webhook` | compara | `src/components/automation/WorkflowEditor.tsx`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `type` | `website_visit` | escreve | `src/lib/demoData.ts` |
| `type` | `window` | escreve | `public/sw.js` |
| `type` | `won` | compara, escreve, filtra | `src/components/lux/analytics/useAtribuicao.ts`<br>`src/components/lux/analytics/usePipelineFunnel.ts`<br>`src/lib/deal-stages.ts`<br>`src/lib/demoDeals.ts` |
| `type` | `workflow` | escreve | `src/lib/companyTimeline.ts` |
| `status` | `CHANNEL_ERROR` | compara | `src/contexts/ActiveOrgContext.tsx` |
| `status` | `CLOSED` | compara | `src/components/lux/lusha/historico/useHistoricoDeBuscas.ts`<br>`src/contexts/ActiveOrgContext.tsx` |
| `status` | `FAILED` | escreve | `supabase/functions/_shared/apify-gateway.ts` |
| `status` | `SUBSCRIBED` | compara | `src/components/lux/lusha/historico/useHistoricoDeBuscas.ts`<br>`src/contexts/ActiveOrgContext.tsx` |
| `status` | `SUCCEEDED` | escreve | `supabase/functions/_shared/apify-gateway.ts` |
| `status` | `TIMED_OUT` | compara | `src/contexts/ActiveOrgContext.tsx` |
| `status` | `accepting` | compara | `src/pages/AcceptInvite.tsx` |
| `status` | `active` | compara, escreve, filtra | `src/components/lux/AutomationsList.tsx`<br>`src/components/lux/CampaignsView.tsx`<br>`src/components/lux/WorkflowsView.tsx`<br>`src/components/lux/layout/Sidebar.tsx`<br>`src/components/lux/workflows/WorkflowCard.tsx`<br>… +6 |
| `status` | `all` | compara, escreve | `src/components/lux/lusha/SessionsPanel.tsx`<br>`src/components/lux/lusha/historico/useHistoricoDeBuscas.ts`<br>`src/components/lux/lusha/historyUtils.ts` |
| `status` | `already_completed` | compara | `src/hooks/useDsar.ts` |
| `status` | `blocked` | compara, escreve | `src/components/lux/settings/AuditLogStreamPanel.tsx`<br>`supabase/functions/audit-stream-runner/index.ts`<br>`supabase/functions/webhook-dispatcher/index.ts` |
| `status` | `bounced` | compara | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx` |
| `status` | `cancelled` | compara, escreve | `src/components/lux/LushaIntelligenceView.tsx`<br>`src/components/lux/lusha/historico/HistoricoDeBuscasCard.tsx`<br>`src/components/lux/lusha/notificacoes/preferenciasDeNotificacao.ts`<br>`src/components/lux/monitoring/ExecucoesTab.tsx`<br>`src/components/lux/settings/AccountDeletionPanel.tsx`<br>… +3 |
| `status` | `circuit_open` | escreve | `supabase/functions/webhook-dispatcher/index.ts` |
| `status` | `completed` | compara, escreve, filtra | `src/components/lux/GmapsScraperView.tsx`<br>`src/components/lux/ScrapeResultsView.tsx`<br>`src/components/lux/analytics/useAnalyticsData.ts`<br>`src/components/lux/automations/AutomationEventsFeed.tsx`<br>`src/components/lux/monitoring/AutomationStatusPanel.tsx`<br>… +21 |
| `status` | `concedido` | compara | `src/components/lux/company-detail/tabs/ConsentTab.tsx` |
| `status` | `connected` | escreve | `src/components/lux/SettingsView.tsx` |
| `status` | `crit` | compara | `src/components/lux/monitoring/SlaCompliancePanel.tsx` |
| `status` | `crm_duplicate` | escreve | `supabase/functions/oracle-push-crm/index.ts` |
| `status` | `dead` | compara, escreve | `src/components/lux/monitoring/InstagramEnqueuePanel.tsx`<br>`src/components/lux/monitoring/InstagramResultsPanel.tsx`<br>`supabase/functions/instagram-worker/index.ts`<br>`supabase/functions/retry-policy-tuner/index.ts` |
| `status` | `degraded` | escreve | `supabase/functions/health/index.ts`<br>`supabase/functions/oracle-enrich-contact/index.ts`<br>`supabase/functions/oracle-search-decisors/index.ts` |
| `status` | `done` | compara, escreve | `src/components/lux/LushaIntelligenceView.tsx`<br>`src/components/lux/automations/AutomationStageBadge.tsx`<br>`src/components/lux/lusha/CardNovaBusca.tsx`<br>`src/components/lux/lusha/historico/HistoricoDeBuscasCard.tsx`<br>`src/components/lux/lusha/historico/useHistoricoDeBuscas.ts`<br>… +1 |
| `status` | `draft` | escreve | `src/components/lux/CampaignsView.tsx`<br>`src/lib/demoData.ts` |
| `status` | `empty` | compara, escreve | `src/components/lux/settings/AuditLogStreamPanel.tsx`<br>`supabase/functions/_shared/apollo-cache.ts`<br>`supabase/functions/audit-stream-runner/index.ts` |
| `status` | `enriched` | compara, escreve | `src/hooks/useOracleV2.ts`<br>`supabase/functions/oracle-enrich-contact/index.ts` |
| `status` | `enriching` | compara | `src/components/lux/lusha/oraculo/ResultadosDoOraculoList.tsx` |
| `status` | `error` | compara, escreve | `src/components/lux/LuxImage.tsx`<br>`src/components/lux/integrations/EmailSyncHistorySheet.tsx`<br>`src/pages/AcceptInvite.tsx`<br>`supabase/functions/_shared/enrichment-waterfall.ts`<br>`supabase/functions/_shared/oracle-logger.ts`<br>… +9 |
| `status` | `error_auth` | compara | `supabase/functions/oracle-enrich-contact/index.ts` |
| `status` | `error_crm` | escreve | `supabase/functions/oracle-push-crm/index.ts` |
| `status` | `error_other` | compara, escreve | `supabase/functions/oracle-enrich-contact/index.ts` |
| `status` | `error_rate_limit` | compara | `supabase/functions/oracle-enrich-contact/index.ts` |
| `status` | `expired` | compara, escreve | `src/components/lux/ScrapeResultsView.tsx`<br>`src/components/lux/lusha/LushaCookieHealthBanner.tsx`<br>`supabase/functions/lusha-cookie-health/index.ts`<br>`supabase/functions/prune-job-exports/index.ts` |
| `status` | `expiring_soon` | compara | `src/components/lux/lusha/LushaCookieHealthBanner.tsx` |
| `status` | `failed` | compara, escreve, filtra | `src/components/lux/LushaIntelligenceView.tsx`<br>`src/components/lux/automations/AutomationEventsFeed.tsx`<br>`src/components/lux/campaigns/CampaignTrackingDrawer.tsx`<br>`src/components/lux/integrations/WebhooksPanel.tsx`<br>`src/components/lux/lusha/SessionsPanel.tsx`<br>… +25 |
| `status` | `falha_tecnica` | compara, escreve | `src/hooks/useSatisfaction.ts`<br>`src/pages/SurveyResponse.tsx` |
| `status` | `fulfilled` | compara | `src/components/lux/StakeholderFinderView.tsx` |
| `status` | `healthy` | compara, escreve | `src/components/lux/layout/Sidebar.tsx`<br>`src/components/lux/lusha/LushaCookieHealthBanner.tsx`<br>`supabase/functions/_shared/places-fallback.ts`<br>`supabase/functions/health/index.ts`<br>`supabase/functions/lusha-cookie-health/index.ts` |
| `status` | `hit` | compara, escreve | `supabase/functions/_shared/apollo-cache.ts`<br>`supabase/functions/_shared/enrichment-waterfall.ts`<br>`supabase/functions/oracle-enrich-contact/index.ts` |
| `status` | `investigating` | escreve | `src/components/lux/monitoring/IncidentsPanel.tsx`<br>`src/hooks/useStatusPage.ts` |
| `status` | `link_invalido` | compara, escreve | `src/hooks/useSatisfaction.ts`<br>`src/pages/SurveyResponse.tsx` |
| `status` | `loading` | compara | `src/components/lux/LuxImage.tsx` |
| `status` | `masked` | compara, escreve | `supabase/functions/_shared/lusha-client.ts` |
| `status` | `miss` | compara, escreve | `supabase/functions/oracle-enrich-contact/index.ts` |
| `status` | `missing` | escreve | `supabase/functions/oracle-pull-crm/index.ts` |
| `status` | `nao_encontrado` | compara, escreve | `src/hooks/useSatisfaction.ts`<br>`src/pages/SurveyResponse.tsx` |
| `status` | `not_found` | compara, escreve | `src/hooks/useCnpjEnrich.ts`<br>`src/lib/enrichFailureMessages.ts`<br>`supabase/functions/cnpj-enrich-worker/index.ts`<br>`supabase/functions/cnpj-enrich/index.ts`<br>`supabase/functions/cnpj-settings-status/index.ts`<br>… +1 |
| `status` | `not_linked` | escreve | `supabase/functions/oracle-pull-crm/index.ts` |
| `status` | `nota_invalida` | compara, escreve | `src/hooks/useSatisfaction.ts`<br>`src/pages/SurveyResponse.tsx` |
| `status` | `ok` | compara, escreve | `src/components/lux/GmapsScraperView.tsx`<br>`src/components/lux/monitoring/ScrapeQueuePanel.tsx`<br>`src/components/lux/monitoring/SlaCompliancePanel.tsx`<br>`src/hooks/useSatisfaction.ts`<br>`src/pages/AcceptInvite.tsx`<br>… +3 |
| `status` | `paused` | compara, escreve | `src/components/lux/AutomationsList.tsx`<br>`src/components/lux/workflows/RunHistoryDrawer.tsx`<br>`src/components/lux/workflows/WorkflowCard.tsx`<br>`src/lib/demoData.ts`<br>`supabase/functions/workflow-engine/execucao.ts` |
| `status` | `pending` | compara, escreve, filtra | `src/components/lux/CampaignsView.tsx`<br>`src/components/lux/EditCompanyDialog.tsx`<br>`src/components/lux/GmapsScraperView.tsx`<br>`src/components/lux/campaigns/CampaignRecipientsDrawer.tsx`<br>`src/components/lux/campaigns/CampaignTrackingDrawer.tsx`<br>… +17 |
| `status` | `procesado` | escreve | `supabase/functions/export-scrape-job/schema.ts` |
| `status` | `processing` | compara, escreve | `src/components/lux/LushaIntelligenceView.tsx`<br>`src/components/lux/lusha/historico/HistoricoDeBuscasCard.tsx`<br>`src/components/lux/lusha/historyUtils.ts`<br>`src/hooks/useAutomationsMonitor.ts` |
| `status` | `queued` | compara, escreve, filtra | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx`<br>`src/components/lux/lusha/historico/HistoricoDeBuscasCard.tsx`<br>`src/components/lux/lusha/historico/useHistoricoDeBuscas.ts`<br>`src/components/lux/lusha/historyUtils.ts`<br>`src/hooks/useAutomationsMonitor.ts`<br>… +11 |
| `status` | `refresh_failed` | compara, escreve | `src/components/lux/integrations/EmailSyncHistorySheet.tsx`<br>`supabase/functions/email-poll-replies/index.ts` |
| `status` | `rejected` | compara | `supabase/functions/email-writer-bulk/index.ts`<br>`supabase/functions/scrape-queue-worker/index.ts` |
| `status` | `replied` | compara | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx` |
| `status` | `resolved` | compara, escreve | `src/components/lux/monitoring/IncidentsPanel.tsx`<br>`src/hooks/useStatusPage.ts`<br>`src/pages/StatusPage.tsx` |
| `status` | `retry` | escreve | `supabase/functions/instagram-worker/index.ts` |
| `status` | `retrying` | compara, escreve | `src/components/lux/integrations/WebhooksPanel.tsx`<br>`src/hooks/useWebhooks.ts`<br>`supabase/functions/webhook-dispatcher/index.ts` |
| `status` | `revogado` | compara, escreve, filtra | `src/components/lux/company-detail/tabs/ConsentTab.tsx`<br>`supabase/functions/campaign-dispatch/index.ts` |
| `status` | `running` | compara, escreve | `src/components/lux/AutomationsList.tsx`<br>`src/components/lux/GmapsScraperView.tsx`<br>`src/components/lux/monitoring/AutomationStatusPanel.tsx`<br>`src/components/lux/monitoring/ExecucoesTab.tsx`<br>`src/components/lux/monitoring/InstagramResultsPanel.tsx`<br>… +8 |
| `status` | `sending` | escreve | `supabase/functions/message-send/index.ts`<br>`supabase/functions/webhook-dispatcher/index.ts` |
| `status` | `sent` | compara, escreve, filtra | `src/components/lux/analytics/useAtribuicao.ts`<br>`src/components/lux/campaigns/CampaignTrackingDrawer.tsx`<br>`src/components/lux/settings/AuditLogStreamPanel.tsx`<br>`src/hooks/useAuditLogStreams.ts`<br>`src/hooks/useScheduledReports.ts`<br>… +2 |
| `status` | `sent_to_crm` | escreve | `src/hooks/useOracleV2.ts`<br>`supabase/functions/oracle-push-crm/index.ts` |
| `status` | `skipped` | compara, escreve | `src/components/lux/integrations/EmailSyncHistorySheet.tsx`<br>`src/hooks/useScheduledReports.ts`<br>`supabase/functions/_shared/registro-de-pulo-do-relatorio.ts`<br>`supabase/functions/_shared/workflow-steps.ts`<br>`supabase/functions/email-poll-replies/index.ts`<br>… +5 |
| `status` | `started` | compara | `src/components/lux/monitoring/AutomationStatusPanel.tsx` |
| `status` | `string` | compara | `src/components/lux/lusha/LushaCookieHealthBanner.tsx` |
| `status` | `succeeded` | compara, escreve, filtra | `src/components/lux/automations/AutomationEventsFeed.tsx`<br>`src/components/lux/monitoring/AutomationStatusPanel.tsx`<br>`src/components/lux/monitoring/InstagramResultsPanel.tsx`<br>`src/components/lux/monitoring/MultiQueueResilienceCard.tsx`<br>`src/components/lux/monitoring/SystemRecoveryPanel.tsx`<br>… +3 |
| `status` | `success` | compara, escreve | `src/components/lux/integrations/EmailSyncHistorySheet.tsx`<br>`src/components/lux/lusha/SessionsPanel.tsx`<br>`supabase/functions/cnpj-enrich-worker/index.ts`<br>`supabase/functions/cnpj-enrich/index.ts`<br>`supabase/functions/cnpj-settings-status/index.ts`<br>… +4 |
| `status` | `timeout` | escreve | `src/hooks/useCnpjEnrich.ts` |
| `status` | `unchanged` | escreve | `supabase/functions/oracle-pull-crm/index.ts` |
| `status` | `unhealthy` | escreve | `supabase/functions/_shared/places-fallback.ts`<br>`supabase/functions/health/index.ts` |
| `status` | `unknown` | compara, escreve | `src/components/lux/lusha/LushaCookieHealthBanner.tsx`<br>`supabase/functions/lusha-cookie-health/index.ts` |
| `status` | `updated` | escreve | `src/hooks/useOracleV2.ts`<br>`supabase/functions/oracle-pull-crm/index.ts` |
| `status` | `verified` | compara, escreve | `src/components/auth/MFAVerify.tsx`<br>`src/components/lux/settings/MFASetup.tsx`<br>`src/hooks/useMFA.ts`<br>`src/lib/mfa-policy.ts`<br>`supabase/functions/_shared/leadcontact-client.ts` |
| `status` | `warn` | compara | `src/components/lux/monitoring/SlaCompliancePanel.tsx` |
| `status` | `warning` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `status` | `working` | compara | `src/components/lux/GmapsScraperView.tsx`<br>`src/components/lux/monitoring/ExecucoesTab.tsx`<br>`src/components/lux/monitoring/JobDetailsSheet.tsx` |
| `phase` | `all` | compara, escreve | `src/components/lux/monitoring/AutomationLogsPanel.tsx`<br>`src/hooks/useAutomationLogs.ts` |
| `phase` | `enrich` | escreve | `src/components/automation/WorkflowEditor.tsx`<br>`src/components/lux/WorkflowsView.tsx` |
| `phase` | `execute` | filtra | `supabase/functions/retry-policy-tuner/index.ts` |
| `phase` | `fail` | escreve | `supabase/functions/web-scrape-worker/index.ts` |
| `phase` | `ipc_score` | escreve | `src/components/automation/WorkflowEditor.tsx`<br>`src/components/lux/WorkflowsView.tsx` |
| `phase` | `preflight` | escreve | `supabase/functions/oracle-cookies-preflight/index.ts` |
| `phase` | `scrape` | compara, escreve | `src/components/automation/WorkflowEditor.tsx`<br>`src/components/lux/WorkflowsView.tsx`<br>`supabase/functions/_shared/workflow-phases.ts`<br>`supabase/functions/_shared/workflow-steps.ts` |
| `role` | `CEO` | escreve | `src/lib/demoData.ts` |
| `role` | `CFO` | escreve | `src/lib/demoData.ts` |
| `role` | `CTO` | escreve | `src/lib/demoData.ts` |
| `role` | `admin` | compara, escreve, filtra | `src/components/lux/OrganizationsView.tsx`<br>`src/components/lux/company-detail/tabs/ConsentTab.tsx`<br>`src/components/lux/monitoring/ApiLatencyAlertSettingsCard.tsx`<br>`src/components/lux/monitoring/CircuitBreakerAlertSettingsCard.tsx`<br>`src/components/lux/monitoring/DlqAlertSettingsCard.tsx`<br>… +19 |
| `role` | `agent` | compara, escreve | `src/components/lux/AIAgentView.tsx` |
| `role` | `manager` | compara | `src/components/lux/company-detail/tabs/ConsentTab.tsx`<br>`src/hooks/usePermissions.ts` |
| `role` | `sdr` | escreve | `supabase/functions/rls-tests/index.ts` |
| `role` | `system` | escreve | `supabase/functions/ai-agent/index.ts`<br>`supabase/functions/conversation-intel/index.ts`<br>`supabase/functions/email-writer-bulk/index.ts`<br>`supabase/functions/lead-score-ai/index.ts`<br>`supabase/functions/web-scrape-extract/index.ts` |
| `role` | `user` | compara, escreve | `src/components/lux/AIAgentView.tsx`<br>`supabase/functions/_shared/rlsTableRegistry.ts`<br>`supabase/functions/ai-agent/index.ts`<br>`supabase/functions/conversation-intel/index.ts`<br>`supabase/functions/email-writer-bulk/index.ts`<br>… +2 |
| `role` | `viewer` | escreve | `supabase/functions/scim/index.ts` |
| `last_status` | `failed` | compara | `src/components/lux/monitoring/SystemRecoveryPanel.tsx` |
| `last_status` | `ok` | compara, escreve | `src/components/lux/EspelhoView.tsx`<br>`src/hooks/useEspelhoEntidades.ts` |
| `stage` | `ds-ganho` | compara | `src/lib/demoDeals.ts` |
| `stage` | `ds-perdido` | compara | `src/lib/demoDeals.ts` |
| `stage` | `enrichment` | compara | `src/components/lux/automations/AutomationStageBadge.tsx` |
| `stage` | `getDatasetItems` | escreve | `supabase/functions/_shared/apify-gateway.ts` |
| `stage` | `startActorRun` | escreve | `supabase/functions/_shared/apify-gateway.ts` |
| `delivery_status` | `failed` | escreve, filtra | `supabase/functions/campaign-dispatch/envio.ts`<br>`supabase/functions/campaign-dispatch/index.ts` |
| `delivery_status` | `needs_review` | compara, filtra | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx`<br>`supabase/functions/campaign-dispatch/index.ts` |
| `delivery_status` | `sending` | escreve, filtra | `supabase/functions/campaign-dispatch/envio.ts`<br>`supabase/functions/campaign-dispatch/index.ts` |
| `delivery_status` | `sent` | escreve | `supabase/functions/campaign-dispatch/envio.ts`<br>`supabase/functions/campaign-dispatch/index.ts` |
| `enrichment_status` | `crm_duplicate` | compara, escreve | `src/components/lux/lusha/oraculo/PushProgressBar.tsx`<br>`supabase/functions/oracle-push-crm/index.ts` |
| `enrichment_status` | `enriched` | compara, escreve, filtra | `src/components/lux/lusha/OracleV2Panel.tsx`<br>`src/components/lux/lusha/oraculo/ResultadosDoOraculoList.tsx`<br>`src/hooks/useRevelarDecisor.ts`<br>`supabase/functions/oracle-push-crm/index.ts`<br>`supabase/migrations/20261126260000_reaper_filas_webhook_cnpj_bitrix.sql` |
| `enrichment_status` | `enriching` | compara, escreve, filtra | `src/components/lux/lusha/oraculo/ResultadosDoOraculoList.tsx`<br>`supabase/functions/oracle-enrich-contact/index.ts` |
| `enrichment_status` | `error_crm` | compara, escreve | `src/components/lux/lusha/oraculo/PushProgressBar.tsx`<br>`supabase/functions/oracle-push-crm/index.ts` |
| `enrichment_status` | `error_other` | escreve | `supabase/functions/oracle-enrich-contact/index.ts` |
| `enrichment_status` | `not_found` | compara, escreve | `src/components/lux/lusha/oraculo/PushProgressBar.tsx`<br>`supabase/functions/oracle-enrich-contact/index.ts` |
| `enrichment_status` | `pending` | escreve | `supabase/functions/lusha-search/index.ts` |
| `enrichment_status` | `pending_enrichment` | compara, escreve | `src/components/lux/lusha/OracleV2Panel.tsx`<br>`supabase/functions/lusha-decision-makers/index.ts`<br>`supabase/functions/oracle-search-decisors/index.ts` |
| `enrichment_status` | `pushing_crm` | escreve | `supabase/functions/oracle-push-crm/index.ts` |
| `enrichment_status` | `sent_to_crm` | compara, escreve | `src/components/lux/lusha/oraculo/PushProgressBar.tsx`<br>`supabase/functions/oracle-push-crm/index.ts` |
| `state` | `closed` | compara, escreve | `src/components/lux/monitoring/CircuitBreakerPanel.tsx`<br>`src/components/lux/monitoring/circuitBreakerHistory.ts`<br>`supabase/functions/_shared/circuit-breaker.ts` |
| `state` | `degraded` | compara | `src/components/lux/monitoring/MonitoringView.tsx` |
| `state` | `half-open` | compara, escreve, filtra | `supabase/functions/_shared/circuit-breaker.ts` |
| `state` | `open` | compara, filtra | `src/components/lux/monitoring/CircuitBreakerPanel.tsx`<br>`src/components/lux/monitoring/circuitBreakerHistory.ts`<br>`supabase/functions/_shared/circuit-breaker.ts` |
| `state` | `operational` | compara | `src/components/lux/monitoring/MonitoringView.tsx` |
| `state` | `outage` | compara | `src/components/lux/monitoring/MonitoringView.tsx` |
| `estado` | `indisponivel` | compara | `src/hooks/usePushSubscription.ts` |
| `estado` | `ligado` | compara | `src/components/lux/settings/PushNotificationsPanel.tsx`<br>`src/hooks/usePushSubscription.ts` |
| `estado` | `negado` | compara | `src/components/lux/settings/PushNotificationsPanel.tsx`<br>`src/hooks/usePushSubscription.ts` |
| `campaign_status` | `draft` | escreve | `src/integrations/supabase/types.ts` |
| `scrape_queue_status` | `queued` | escreve | `src/integrations/supabase/types.ts` |
| `step` | `batch_done` | escreve | `supabase/functions/oracle-enrich-contact/index.ts` |
| `step` | `call` | escreve | `src/lib/demoData.ts` |
| `step` | `cb_check` | escreve | `supabase/functions/oracle-enrich-contact/index.ts`<br>`supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `company_search` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `cookie_preflight` | escreve | `supabase/functions/oracle-enrich-contact/index.ts`<br>`supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `credit_budget` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `dedup_leads` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `dept_fallback_apollo` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `dept_resolve` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `dept_search` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `email_intro` | escreve | `src/lib/demoData.ts` |
| `step` | `email_reengagement` | escreve | `src/lib/demoData.ts` |
| `step` | `enrich_email` | escreve | `supabase/functions/oracle-enrich-contact/index.ts` |
| `step` | `enrich_phone` | escreve | `supabase/functions/oracle-enrich-contact/index.ts` |
| `step` | `follow_up` | escreve | `src/lib/demoData.ts` |
| `step` | `follow_up_1` | escreve | `src/lib/demoData.ts` |
| `step` | `follow_up_2` | escreve | `src/lib/demoData.ts` |
| `step` | `idempotent_hit` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `insert_contacts` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `linkedin_connect` | escreve | `src/lib/demoData.ts` |
| `step` | `lock_contacts` | escreve | `supabase/functions/oracle-enrich-contact/index.ts` |
| `step` | `number` | compara | `supabase/functions/campaign-dispatch/index.ts` |
| `step` | `object` | compara | `src/lib/campaigns.ts` |
| `step` | `org_check` | escreve | `supabase/functions/oracle-enrich-contact/index.ts`<br>`supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `push_crm` | escreve | `supabase/functions/oracle-push-crm/index.ts` |
| `step` | `rate_limit` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `read_pricing` | escreve | `supabase/functions/oracle-enrich-contact/index.ts` |
| `step` | `record_enrichment_cost` | escreve | `supabase/functions/oracle-enrich-contact/index.ts` |
| `step` | `search_done` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `step` | `session_create` | escreve | `supabase/functions/oracle-search-decisors/index.ts` |
| `health_status` | `error` | compara | `supabase/functions/lusha-cookie-health/index.ts`<br>`supabase/functions/lusha-search/index.ts`<br>`supabase/functions/oracle-cookies-preflight/index.ts` |
| `health_status` | `expired` | compara, escreve | `supabase/functions/_shared/cookies.ts`<br>`supabase/functions/lusha-cookie-health/index.ts`<br>`supabase/functions/lusha-search/index.ts`<br>`supabase/functions/oracle-cookies-preflight/index.ts` |
| `health_status` | `expiring_soon` | compara | `supabase/functions/lusha-cookie-health/index.ts` |
| `situacao` | `enviado` | compara, escreve | `supabase/functions/campaign-dispatch/envio.ts`<br>`supabase/functions/campaign-dispatch/index.ts` |
| `situacao` | `esgotado` | compara | `supabase/functions/campaign-dispatch/index.ts` |
| `situacao` | `reserva_em_andamento` | compara, escreve | `supabase/functions/campaign-dispatch/envio.ts`<br>`supabase/functions/campaign-dispatch/index.ts` |
| `email_validation_status` | `invalido` | filtra | `supabase/functions/campaign-enqueue-recipients/index.ts` |
| `email_validation_status` | `valido` | escreve | `supabase/functions/email-verify/index.ts` |
| `etapa` | `arquivo` | escreve | `supabase/functions/prune-job-exports/index.ts` |
| `etapa` | `arquivo-orfao` | escreve | `supabase/functions/prune-job-exports/index.ts` |
| `current_step` | `enrich` | escreve | `supabase/functions/workflow-engine/execucao.ts` |
| `current_step` | `ipc_score` | escreve | `supabase/functions/workflow-engine/execucao.ts` |
| `current_step` | `save` | escreve | `supabase/functions/workflow-engine/execucao.ts` |
| `current_step` | `scrape` | escreve | `supabase/functions/workflow-engine/execucao.ts` |

### E.4 Enums e listas de valores

| Nome | Valores | Onde |
|---|---|---|
| app_role | `admin`, `sdr`, `viewer`, `manager` | banco |
| audit_action | `create`, `update`, `delete`, `execute` | banco |
| automation_status | `pending`, `running`, `completed`, `failed`, `cancelled` | banco |
| campaign_status | `draft`, `active`, `paused`, `completed`, `archived` | banco |
| scrape_job_status | `pending`, `running`, `working`, `completed`, `failed`, `cancelled` | banco |
| scrape_queue_status | `queued`, `processing`, `succeeded`, `dead` | banco |
| web_scrape_status | `queued`, `processing`, `succeeded`, `failed`, `dead` | banco |
| workflow_status | `draft`, `active`, `paused`, `completed`, `failed`, `running`, `archived` | banco |
| StepType | email \| wait \| condition \| notify \| webhook \| tag \| scrape \| enrich \| filter | `src/components/automation/WorkflowEditor.tsx` |
| ScoreRange | all \| 90+ \| 75-89 \| 60-74 \| <60 | `src/components/lux/company-filters-utils.ts` |
| LifecycleStage | lead \| mql \| sql \| oportunidade \| cliente \| churn | `src/components/lux/company-filters-utils.ts` |
| ScoreTier | excelente \| bom \| regular \| baixo | `src/components/lux/company-filters-utils.ts` |
| ScoreStyleVariant | padrao \| anel \| simples | `src/components/lux/company-filters-utils.ts` |
| Forca | high \| medium \| low | `src/components/lux/company-detail/strength.ts` |
| SearchPhase | idle \| queued \| processing \| done \| failed \| cancelled | `src/components/lux/lusha/CardNovaBusca.tsx` |
| DetailsKind | certifications \| courses \| awards | `src/components/lux/lusha/DetailsModal.tsx` |
| DMHistoryStatus | done \| failed \| cancelled \| processing \| queued | `src/components/lux/lusha/historyUtils.ts` |
| InviteFilter | all \| pending \| accepted \| revoked \| expired | `src/components/lux/organizations/InviteSection.tsx` |
| RealtimeStatus | conectado \| conectando \| desconectado | `src/contexts/active-org-context.ts` |
| AccountDeletionStatus | none \| pending \| cancelled \| completed | `src/hooks/useAccountDeletion.ts` |
| LatencySeverity | critical \| warning \| ok | `src/hooks/useApiLatency.ts` |
| FormatoStream | ndjson \| cef \| json | `src/hooks/useAuditLogStreams.ts` |
| AUTOMATION_TABLES | "scrape_jobs", "workflow_runs", "workflows", "automation_steps", | `src/hooks/useAuditTrail.ts` |
| AutomationStage | scraping \| enrichment \| localization | `src/hooks/useAutomationsMonitor.ts` |
| StageStatus | done \| pending | `src/hooks/useAutomationsMonitor.ts` |
| CircuitBreakerState | closed \| open \| half-open | `src/hooks/useCircuitBreakers.ts` |
| CnpjEnrichStatus | idle \| loading \| queued \| success \| not_found \| invalid \| error | `src/hooks/useCnpjEnrich.ts` |
| StatusConsentimento | concedido \| revogado | `src/hooks/useConsentimento.ts` |
| FINALIDADES | "marketing_email", "marketing_whatsapp", "marketing_sms", "enriquecimento", "analytics", "compartilhamento_terceiros", | `src/hooks/useConsentimento.ts` |
| AlertSeverity | critical \| warning \| ok | `src/hooks/useDbHealth.ts` |
| CAMPOS_RESTAURAVEIS_DA_TAREFA | "deal_id", "title", "description", "due_at", "remind_at", "priority", "assigned_to", "recurrence", "completed", "completed_at", "snoozed_until", | `src/hooks/useDeals.ts` |
| DlqQueueKind | scrape \| web | `src/hooks/useDlqAlertSettings.ts` |
| DlqHealthSeverity | critical \| warning \| ok | `src/hooks/useDlqHealth.ts` |
| DlqMotor | instagram \| web | `src/hooks/useDlqReplay.ts` |
| DsarRequestType | access \| portability \| erasure \| rectification | `src/hooks/useDsar.ts` |
| DsarStatus | pending \| processing \| completed \| rejected | `src/hooks/useDsar.ts` |
| EmailAccountAuditAction | connected \| disconnected \| scope_changed \| tokens_refreshed \| reactivated \| deactivated \| error_recorded \| polled \| updated | `src/hooks/useEmailAccountAuditLog.ts` |
| SuppressionReason | unsubscribe \| bounce \| complaint \| manual | `src/hooks/useEmailSuppressions.ts` |
| EmailSyncStatus | success \| error \| skipped \| refresh_failed | `src/hooks/useEmailSyncLog.ts` |
| TEMPLATE_CATEGORIES | "prospeccao", "follow-up", "reuniao", "proposta", "reativacao", "geral", | `src/hooks/useEmailTemplates.ts` |
| TEMPLATE_VARIABLES | "{{empresa}}", "{{contato}}", "{{cargo}}", "{{cidade}}", "{{segmento}}", "{{remetente}}", | `src/hooks/useEmailTemplates.ts` |
| EspelhoEntidade | fornecedor \| transportadora | `src/hooks/useEspelhoEntidades.ts` |
| InstagramTargetType | profile \| posts \| hashtag \| comments | `src/hooks/useInstagramResults.ts` |
| LeaderboardMetric | won_value \| won_deals \| activities \| new_companies | `src/hooks/useLeaderboard.ts` |
| LostReasonCategory | price \| competitor \| timing \| no_budget \| no_fit \| no_response \| internal \| other | `src/hooks/useLostReasons.ts` |
| MembershipAuditAction | added \| removed \| role_changed \| left \| other | `src/hooks/useMembershipAuditLog.ts` |
| MessageChannelKind | whatsapp \| sms | `src/hooks/useMessageChannels.ts` |
| View | dashboard \| icp \| workflows \| companies \| intent \| campaigns \| ai-agent \| analytics \| settings \| gmaps \| map \| stakeholders \| scrape-results \| organizations \| deals \| integrations \| org-violations \| rls-discovery \| monitoring \| automations \| recycle-bin \| suppressions \| lusha \| espelho | `src/hooks/useNavigationHistory.ts` |
| NavigationDirection | forward \| back | `src/hooks/useNavigationHistory.ts` |
| NbaActionType | follow_up \| call \| email \| linkedin \| meeting \| proposal \| reengage \| close | `src/hooks/useNextBestActions.ts` |
| NbaChannel | email \| phone \| linkedin \| in_person | `src/hooks/useNextBestActions.ts` |
| CATEGORIAS_DE_NOVIDADE | "feature", "fix", "improvement", "security", "breaking", | `src/hooks/useNovidadesAdmin.ts` |
| PAPEIS_GLOBAIS | "admin", "manager", "sdr", "viewer" | `src/hooks/usePapeisGlobais.ts` |
| PiiCategory | email \| phone \| cpf \| cnpj \| credit_card \| secret | `src/hooks/usePiiRules.ts` |
| PiiAction | mask \| redact \| hash | `src/hooks/usePiiRules.ts` |
| ReaperAlertReason | dead_detected \| no_recent_run | `src/hooks/useReaperAlerts.ts` |
| PermissionFlag | can_view \| can_create \| can_update \| can_delete \| can_manage | `src/hooks/useRolePermissions.ts` |
| JANELAS_DE_ROTINA | { horas: 24, rotulo: "24 h" }, { horas: 72, rotulo: "3 dias" }, { horas: 168, rotulo: "7 dias" }, | `src/hooks/useRotinasHttp.ts` |
| GoalPeriod | month \| quarter \| year | `src/hooks/useSalesGoals.ts` |
| GoalMetric | won_value \| won_deals \| activities \| new_companies | `src/hooks/useSalesGoals.ts` |
| SurveyKind | nps \| csat | `src/hooks/useSatisfaction.ts` |
| ReportMetric | conversion \| enrichment \| pipeline \| campaigns | `src/hooks/useScheduledReports.ts` |
| ReportFrequency | daily \| weekly \| monthly | `src/hooks/useScheduledReports.ts` |
| Skin | gold \| blue \| green \| red \| purple \| orange | `src/hooks/useSkin.ts` |
| ComponentState | operational \| degraded \| outage \| unknown | `src/hooks/useStatusPage.ts` |
| ResultadoLogin | pendente \| sucesso \| falha \| bloqueado | `src/hooks/useTentativasLogin.ts` |
| FiltroResultado | todos \| sucesso \| falha \| bloqueado | `src/hooks/useTentativasLogin.ts` |
| WebhookHealth | ativo \| com-falhas \| desativado-por-erro | `src/hooks/useWebhooks.ts` |
| WEBHOOK_EVENTS | "companies.insert", "companies.update", "companies.delete", "deals.insert", "deals.update", "deals.delete", "stakeholders.insert", "stakeholders.update", "stakeholders.delete", "security.org_violation_threshold", "scrape_jobs.completed", "scrape_jobs.failed", "workflows.completed", "workflows.failed … | `src/hooks/useWebhooks.ts` |
| TipoDeEventoDoRun | run_claimed \| step_started \| step_completed \| step_failed \| run_completed \| run_failed \| run_paused \| run_resumed | `src/hooks/useWorkflowRunEvents.ts` |
| AcaoDoWorkspace | convite_criado \| convite_revogado \| convite_aceito \| convite_expirado \| convite_atualizado \| workspace_criado \| workspace_renomeado \| workspace_atualizado | `src/hooks/useWorkspaceActivity.ts` |
| ABAS_DO_LABORATORIO | 'resilience', 'resilience-report', 'retry-tuner', 'chaos', 'monte-carlo', 'qa-history', | `src/lib/abaLaboratorio.ts` |
| ModeloAtribuicao | primeiro \| ultimo \| linear | `src/lib/attribution.ts` |
| CanalDeToque | campanha \| ligacao \| reuniao \| linkedin \| mensagem | `src/lib/attribution.ts` |
| RELATORIOS_BI | "summary", "funnel", "sectors", "sources", "campaigns", "scrapes", "workflows", | `src/lib/bi-embed.ts` |
| SituacaoDeInicio | sem-data \| agendada \| iniciada | `src/lib/campaign-start.ts` |
| CampaignStatus | active \| paused \| draft \| completed | `src/lib/campaigns.ts` |
| EventoConversao | aberto \| ganho | `src/lib/cohort.ts` |
| DealStageKind | open \| won \| lost | `src/lib/contentRecommendation.ts` |
| CsvDelimiter | , \| ; \| \t | `src/lib/csv-import.ts` |
| DashboardLargura | full \| half | `src/lib/dashboard-layout.ts` |
| StageType | open \| won \| lost | `src/lib/deal-stages.ts` |
| EmailErrorKind | auth \| sync | `src/lib/emailErrorMessages.ts` |
| EmailErrorSeverity | warning \| error \| fatal | `src/lib/emailErrorMessages.ts` |
| EnrichFailureSeverity | warning \| error | `src/lib/enrichFailureMessages.ts` |
| HelpCategoryId | primeiros-passos \| prospeccao \| automacao \| vendas \| dados-lgpd \| api \| conta | `src/lib/helpContent.ts` |
| TERMINAIS | "completed", "failed", "cancelled" | `src/lib/monitoringJobStatus.ts` |
| AppRole | admin \| manager \| sdr \| viewer | `src/lib/permissions.ts` |
| Action | view \| create \| edit \| delete \| manage | `src/lib/permissions.ts` |
| Entity | companies \| stakeholders \| deals \| campaigns \| workflows \| scrape_jobs \| integrations \| members \| invites \| audit_logs | `src/lib/permissions.ts` |
| CheckSeverity | ok \| warning \| error | `src/lib/redirectUriChecklist.ts` |
| Origem | error \| unhandledrejection \| react \| query | `src/lib/reportarErro.ts` |
| Sentimento | positivo \| neutro \| negativo | `src/lib/social-signals.ts` |
| TipoMidia | imagem \| video \| carrossel | `src/lib/social-signals.ts` |
| ContactSource | lusha \| apollo | `src/lib/sourceQualityReport.ts` |
| TaskRecurrence | none \| daily \| weekly \| monthly | `src/lib/ta[REDACTED].ts` |
| VARIAVEIS_OBRIGATORIAS | "VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_PROJECT_ID", | `src/lib/validarEnv.ts` |
| VisibilidadeRegistro | private \| team \| org | `src/lib/visibility.ts` |
| CapacidadeDeCusto | email \| phone \| both | `src/lib/api/enrichmentCost.ts` |
| WorkflowPhase | scrape \| enrich \| ipc_score | `src/lib/api/workflows.ts` |
| SortKey | date \| volume | `src/lib/dlq/aggregations.ts` |
| SortDir | asc \| desc | `src/lib/dlq/aggregations.ts` |
| Classification | improved \| regressed \| stable \| new \| removed | `src/lib/resilience/compareReport.ts` |
| GapSeverity | critical \| warning \| info | `src/lib/resilience/report.ts` |
| FaultType | timeout \| rate_limit \| server_5xx \| client_4xx \| unavailable | `src/lib/resilience/simulator.ts` |
| EVENTOS_DE_WORKFLOW | "lead_criado", "negocio_mudou_estagio", "sinal_de_intencao", | `src/lib/workflows/eventos.ts` |
| FaultKind | rate_limit_429 \| timeout \| actor_run_failed \| empty_dataset | `supabase/functions/_shared/apify-gateway.ts` |
| ApifyRunStatus | READY \| RUNNING \| SUCCEEDED \| FAILED \| TIMING-OUT \| TIMED-OUT \| ABORTING \| ABORTED | `supabase/functions/_shared/apify-gateway.ts` |
| ApolloRateReason | ok \| cooldown \| minute_limit \| daily_limit \| unavailable | `supabase/functions/_shared/apollo-cache.ts` |
| FormatoStream | ndjson \| json \| cef | `supabase/functions/_shared/audit-stream-format.ts` |
| UpsertStrategy | place_id \| name_source \| manual | `supabase/functions/_shared/companies-upsert.ts` |
| VersaoContrato | v1 \| v2 | `supabase/functions/_shared/contrato-versao.ts` |
| ServicoCookie | lusha \| leadcontact \| linkedin | `supabase/functions/_shared/cookies.ts` |
| CrmStatus | sent_to_crm \| crm_duplicate \| error_crm | `supabase/functions/_shared/crm-funil.ts` |
| TONS_VALIDOS | "consultivo", "direto", "amigavel", "formal" | `supabase/functions/_shared/email-writer.ts` |
| CapacidadeDeEnriquecimento | email \| phone | `supabase/functions/_shared/enrichment-waterfall.ts` |
| StatusDeProvider | hit \| miss \| error \| skipped | `supabase/functions/_shared/enrichment-waterfall.ts` |
| HikerErrorClass | rate_limit \| server \| network \| client \| not_found \| auth \| timeout | `supabase/functions/_shared/hiker-client.ts` |
| InstagramTargetType | profile \| posts \| hashtag \| comments | `supabase/functions/_shared/instagram-config-hash.ts` |
| LogLevel | info \| warn \| error | `supabase/functions/_shared/log-estruturado.ts` |
| OperacaoLusha | companyName \| search-agent | `supabase/functions/_shared/lusha-client.ts` |
| TipoSinalNoticia | news \| hiring \| funding \| layoffs \| exec_change | `supabase/functions/_shared/news-signals.ts` |
| NotificationPrefKey | email_notifs \| signal_notifs \| scrape_notifs \| weekly_report \| enrichment_notifs \| task_notifs | `supabase/functions/_shared/notification-preferences.ts` |
| OmkarReviewsSort | newest \| most_relevant \| highest_rating \| lowest_rating | `supabase/functions/_shared/omkar-gmaps-config.ts` |
| LogLevel | info \| warn \| error | `supabase/functions/_shared/oracle-logger.ts` |
| MotivoDoLinkInvalido | url_invalida \| destinatario_invalido \| assinatura_invalida \| sem_configuracao | `supabase/functions/_shared/pagina-de-link-invalido.ts` |
| TierPlaces | essentials \| pro \| enterprise | `supabase/functions/_shared/places-usage.ts` |
| AppEnv | dev \| staging \| prod | `supabase/functions/_shared/rlsTableRegistry.ts` |
| ResultadoSmtp | entregavel \| inexistente \| catch_all \| indefinido | `supabase/functions/_shared/smtp-check.ts` |
| PORTAS_SMTP | 25, 587 | `supabase/functions/_shared/smtp-check.ts` |
| StatusValidacaoEmail | valido \| invalido \| inexistente | `supabase/functions/_shared/validacao-email.ts` |
| WEBHOOK_RETRY_DELAYS_MINUTES | 1, 5, 15, 60, 360 | `supabase/functions/_shared/webhook-backoff.ts` |
| WORKFLOW_PHASES | "scrape", "enrich", "ipc_score" | `supabase/functions/_shared/workflow-phases.ts` |
| TIPOS_DE_PASSO_DE_ACAO | "email", "wait", "condition", "notify", "webhook", "tag", "filter", | `supabase/functions/_shared/workflow-steps.ts` |
| TIPOS_DE_FASE | "scrape", "enrich" | `supabase/functions/_shared/workflow-steps.ts` |
| RAMOS_DE_PASSO | "herdar", "sempre", "se_verdadeiro", "se_falso" | `supabase/functions/_shared/workflow-steps.ts` |
| ScrapeJobStatus | pending \| running \| working \| completed \| failed \| cancelled | `supabase/functions/_shared/domain/scrape-job-machine.ts` |
| CriterioId | sector \| location \| employees \| revenue \| online_presence | `supabase/functions/_shared/domain/ipc/scoring.ts` |
| NivelPresencaOnline | strong \| medium \| any | `supabase/functions/_shared/domain/ipc/scoring.ts` |
| Provedor | gmail \| outlook | `supabase/functions/calendar-sync/calendario.ts` |
| ACOES | "push", "pull", "both" | `supabase/functions/calendar-sync/schema.ts` |
| SituacaoEnvio | enviado \| recusado \| esgotado \| reserva_de_outra_execucao \| reserva_em_andamento | `supabase/functions/campaign-dispatch/envio.ts` |
| PROVIDERS | "gmail", "outlook" | `supabase/functions/email-oauth-callback/schema.ts` |
| PROVEDORES | "gmail", "outlook" | `supabase/functions/email-oauth-connect/schema.ts` |
| ESCOPOS | "user", "organization" | `supabase/functions/email-oauth-connect/schema.ts` |
| ESCOPOS | "user", "organization" | `supabase/functions/email-poll-replies/schema.ts` |
| ORIGENS | "error", "unhandledrejection", "react", "query", "edge", | `supabase/functions/error-report/schema.ts` |
| ACOES | "push", "pull", "both" | `supabase/functions/pipedrive-sync/schema.ts` |
| ALLOWED_TABLES | "companies", "deals", "stakeholders" | `supabase/functions/public-api/index-constants.ts` |
| RELATORIOS | "summary", "funnel", "sectors", "sources", "campaigns", "scrapes", "workflows", | `supabase/functions/public-api/reports.ts` |
| TIPOS_DE_SUITE | "unit", "edge", "e2e", "integration", "lint", "typecheck", | `supabase/functions/qa-ingest-run/schema.ts` |
| ACOES | "push", "pull", "both" | `supabase/functions/salesforce-sync/schema.ts` |
| Frequencia | daily \| weekly \| monthly | `supabase/functions/send-scheduled-reports/agenda.ts` |
| ORIGENS | "singu", "dp", "todas" | `supabase/functions/sync-espelho/schema.ts` |
| FORMATOS | "markdown", "html", "links" | `supabase/functions/web-scrape-enqueue/schema.ts` |
| FormatoDoDestino | slack \| teams \| discord \| google_chat \| generico | `supabase/functions/webhook-dispatcher/payload-do-destino.ts` |
| EVENTOS_DE_WORKFLOW | "lead_criado", "negocio_mudou_estagio", "sinal_de_intencao", | `supabase/functions/workflow-engine/eventos.ts` |

## F. Validações de entrada

### F.1 Schemas Zod

- **schema** (`src/components/lux/ProxyFormDialog.tsx`, z.object):
  ```ts
  { label: z.string().trim().min(1, "Informe um rótulo").max(80), proxy_type: z.enum(["http", "https", "socks5"]), url: z .string() .trim() .min(5, "URL inválida") .max(500) .refine((v) => /^(https?|socks5):\/\//i.test(v), "URL deve começar com http://, https:// ou socks5://"), is_active: z.boolean(), }
  ```
  - Regras cruzadas (refine): “URL deve começar com http://, https:// ou socks5://”
- **loginSchema** (`src/lib/schemas/auth.ts`, z.object):
  ```ts
  { email: z .string() .trim() .min(1, "O email é obrigatório.") .email("Formato de email inválido.") .max(255, "Email muito longo."), password: z .string() .min(1, "A senha é obrigatória."), }
  ```
- **signupSchema** (`src/lib/schemas/auth.ts`, z.object):
  ```ts
  { email: z .string() .trim() .min(1, "O email é obrigatório.") .email("Formato de email inválido.") .max(255, "Email muito longo."), password: z .string() .min(8, "A senha deve ter pelo menos 8 caracteres.") .max(72, "A senha deve ter no máximo 72 caracteres.") .regex(/[A-Z]/, "A senha deve conter ao menos uma letra maiúscula.") .regex(/[0-9]/, "A senha deve conter ao menos um número.") .regex(/[^A-Za-z0-9]/, "A senha deve conter ao menos um caractere especial."), }
  ```
- **resetEmailSchema** (`src/lib/schemas/auth.ts`, z.object):
  ```ts
  { email: z .string() .trim() .min(1, "O email é obrigatório.") .email("Formato de email inválido."), }
  ```
- **newPasswordSchema** (`src/lib/schemas/auth.ts`, z.object, encadeia refine):
  ```ts
  { password: z .string() .min(8, "A senha deve ter pelo menos 8 caracteres.") .max(72, "A senha deve ter no máximo 72 caracteres.") .regex(/[A-Z]/, "A senha deve conter ao menos uma letra maiúscula.") .regex(/[0-9]/, "A senha deve conter ao menos um número.") .regex(/[^A-Za-z0-9]/, "A senha deve conter ao menos um caractere especial."), confirmPassword: z.string(), }
  ```
  - Regras cruzadas (refine): “As senhas não coincidem.”
- **campaignSchema** (`src/lib/schemas/campaign.ts`, z.object):
  ```ts
  { name: z.string().min(1, "Nome é obrigatório").max(200, "Máximo 200 caracteres"), prospects: z.number().min(0, "Mínimo 0").max(100000, "Máximo 100.000"), }
  ```
- **companySchema** (`src/lib/schemas/company.ts`, z.object):
  ```ts
  { name: z.string().min(1, "Nome é obrigatório").max(200, "Máximo 200 caracteres"), cnpj: z .string() .max(20, "Máximo 20 caracteres") .or(z.literal("")) .refine( (val) => !val || isValidCnpj(val), "CNPJ inválido (14 dígitos e verificadores)", ) .transform((val) => (val ? normalizeCnpj(val) : val)) .optional(), sector: z.string().max(100, "Máximo 100 caracteres").or(z.literal("")).optional(), location: z.string().max(200, "Máximo 200 caracteres").or(z.literal("")).optional(), email: z.union([ z.string().email("Email inválido"), z.literal(""), ]).optional(), phone: z.string().max(30, "Máximo 30 caracteres").or(z.literal("")).optional(), website: z.union([ z.string().url("URL inválida"), z.literal(""), ]).optional(), linkedin_url: z.union([ z.string().url("URL do LinkedIn inválida"), z.litera …
  ```
  - Regras cruzadas (refine): “CNPJ inválido (14 dígitos e verificadores)”
- **scrapeJobSchema** (`src/lib/schemas/scrapeJob.ts`, z.object):
  ```ts
  { name: z.string().min(1, "Nome é obrigatório").max(200, "Máximo 200 caracteres"), keywords: z.string().min(1, "Palavras-chave são obrigatórias").max(500, "Máximo 500 caracteres"), lang: z.enum(["pt", "en", "es"], { message: "Idioma inválido" }), radius: z.number().min(500, "Mínimo 500m").max(50000, "Máximo 50km"), depth: z.number().min(1, "Mínimo 1").max(5, "Máximo 5"), email: z.boolean(), fast_mode: z.boolean(), auto_sync: z.boolean().default(false), // Alinhamento com o contrato do omkarcloud/google-maps-scraper. // Opcionais: ignorados pelo provedor padrão (gosom). country: z.string().length(2, "Use o código ISO de 2 letras").optional(), business_type: z.string().max(120, "Máximo 120 caracteres").optional(), max_cities: z.number().int().positive().max(10000).optional(), max_results: z. …
  ```
- **ScrapeJobConfigSchema** (`supabase/functions/_shared/schemas.ts`, z.object):
  ```ts
  { keywords: z.array(z.string().min(1).max(200)).min(1).max(20), lang: z.string().min(2).max(5).default("pt"), zoom: z.number().int().min(1).max(21).default(15), lat: z.string().max(30).default("0"), lon: z.string().max(30).default("0"), fast_mode: z.boolean().default(false), radius: z.number().int().min(100).max(100000).default(10000), depth: z.number().int().min(1).max(10).default(1), email: z.boolean().default(true), max_time: z.number().int().positive().default(480000000000), proxies: z.array(z.string().max(500)).max(10).default([]), extra_reviews: z.boolean().default(false), // Campos do contrato omkarcloud/google-maps-scraper. Opcionais: o provedor // padrão (gosom) simplesmente os ignora. country: z.string().min(2).max(2).optional(), business_type: z.string().max(120).optional(), max …
  ```
- **CreateScrapeJobSchema** (`supabase/functions/_shared/schemas.ts`, z.object):
  ```ts
  { name: z.string().min(1).max(255), auto_sync: z.boolean().default(false), config: ScrapeJobConfigSchema, }
  ```
- **ScoringCriteriaSchema** (`supabase/functions/_shared/schemas.ts`, z.object):
  ```ts
  { sectors: z.array(z.string()).optional(), locations: z.array(z.string()).optional(), }
  ```
- **IPCConfigSchema** (`supabase/functions/_shared/schemas.ts`, z.object):
  ```ts
  { name: z.string().min(1), criteria: ScoringCriteriaSchema, is_active: z.boolean().default(false), }
  ```
- **MessageSchema** (`supabase/functions/ai-agent/schema.ts`, z.object):
  ```ts
  { message: z .string() .min(1, "Message is required") .max(2000, "Message too long"), /** Organização ativa da tela; sem ela o contexto cai para a org padrão do usuário. */ organization_id: z.string().uuid().optional(), }
  ```
- **CorpoRunner** (`supabase/functions/audit-stream-runner/schema.ts`, z.object):
  ```ts
  { /** Stream a entregar. Ausente no cron = varre os ativos (`index.ts:199-204`). */ stream_id: z.string().min(1).optional(), /** `true` monta a janela e não faz o POST externo (`index.ts:95-97`). */ dry_run: z.boolean().default(false), }
  ```
- **CorpoRateLimit** (`supabase/functions/auth-rate-limit/schema.ts`, z.object):
  ```ts
  { /** E-mail digitado. Vira a chave `${identifier}|${ip}` do contador. */ identifier: z .string() .trim() .min(1) .transform((v) => v.toLowerCase().slice(0, MAX_IDENTIFIER_LEN)), /** Só o valor exato `"login"` registra a tentativa (`index.ts:76`). */ purpose: z.string().optional(), }
  ```
- **CorpoBiEmbed** (`supabase/functions/bi-embed/schema.ts`, z.object):
  ```ts
  { relatorio: z.enum(RELATORIOS).default("summary"), }
  ```
- **idOpcional** (`supabase/functions/calendar-sync/schema.ts`, z.string, encadeia optional):
  ```ts
  
  ```
- **CorpoCalendarSync** (`supabase/functions/calendar-sync/schema.ts`, z.object):
  ```ts
  { // `null` e ausente continuam virando "both", como em `lerAcao`. action: z .enum(ACOES) .nullish() .transform((v) => v ?? "both"), task_id: idOpcional, organization_id: idOpcional, // Mesmo clamp de antes: valor fora da faixa é ajustado, não recusado. limit: z .number() .nullish() .transform((v) => Math.min(Math.max(v ?? LIMITE_PADRAO, LIMITE_MIN), LIMITE_MAX), ), }
  ```
- **CorpoConviteOrg** (`supabase/functions/campaign-dispatch/schema.ts`, z.object):
  ```ts
  { invite_token: z.string().trim().min(1), email: z.string().trim().toLowerCase().regex(EMAIL), invite_url: z.string().trim().regex(URL_HTTPS), }
  ```
- **CorpoEnfileirarDestinatarios** (`supabase/functions/campaign-enqueue-recipients/schema.ts`, z.object):
  ```ts
  { // `.min(1)` antes do formato nao muda o que passa (quem casa o regex tem 36 // caracteres): serve para texto vazio reprovar como `valor_vazio` em vez de // `formato_invalido`. campaign_id: z.string().min(1).regex(UUID), }
  ```
- **CorpoCnpjEnrich** (`supabase/functions/cnpj-enrich/schema.ts`, z.object):
  ```ts
  { cnpj: z.string().min(MIN_CNPJ).max(MAX_CNPJ), }
  ```
- **CorpoConversationIntel** (`supabase/functions/conversation-intel/schema.ts`, z.object, encadeia superRefine):
  ```ts
  { deal_id: z.string().trim().min(1), text: z.string().optional(), text_type: z.string().default("note"), audio_base64: z.string().optional(), audio_mime: z.string().optional(), }
  ```
  - Regras cruzadas (refine): “text muito curto (min ${MIN_TEXT} chars) ou envie audio_base64”
- **DeliverabilitySchema** (`supabase/functions/deliverability-check/schema.ts`, z.object):
  ```ts
  { domain: z .string() .min(3) .max(255) .regex(/^[a-zA-Z0-9][a-zA-Z0-9.-]+[a-zA-Z0-9]$/, "Domínio inválido"), dkim_selector: z .string() .regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/, "Seletor DKIM inválido") .optional() .default("default"), }
  ```
- **CorpoCallbackOAuth** (`supabase/functions/email-oauth-callback/schema.ts`, z.object):
  ```ts
  { /** Authorization code repassado ao provedor no token exchange. */ code: z.string().min(1), /** URL enviada no form do token exchange, como o provedor exige. */ redirect_uri: z.string().min(1), provider: z.enum(PROVIDERS), /** `userId.scopeType.orgId.nonce`; só `[0]` e `[3]` são lidos. */ state: z.string().min(1), }
  ```
- **CorpoOAuthConnect** (`supabase/functions/email-oauth-connect/schema.ts`, z.object):
  ```ts
  { provider: z.enum(PROVEDORES), redirect_uri: z.string().min(1), scope_type: z.enum(ESCOPOS).optional().default("user"), organization_id: z.string().min(1).nullish(), dry_run: z.boolean().optional(), }
  ```
- **CorpoOAuthDisconnect** (`supabase/functions/email-oauth-disconnect/schema.ts`, z.object):
  ```ts
  { account_id: z.string().min(1), revoke: z.boolean().optional().default(true), }
  ```
- **CorpoPollReplies** (`supabase/functions/email-poll-replies/schema.ts`, z.object):
  ```ts
  { account_id: z.string().min(1).nullish(), scope_type: z.enum(ESCOPOS).nullish(), force_retry: z.boolean().optional(), }
  ```
- **EmailVerifySchema** (`supabase/functions/email-verify/schema.ts`, z.object, encadeia refine):
  ```ts
  { email: z.string().email("Endereço de email inválido").optional(), check_mx: z.boolean().optional().default(true), // Sondagem SMTP e opt-in: depende de a porta 25/587 estar liberada na saida // da funcao e custa ~1-3s por endereco. check_smtp: z.boolean().optional().default(false), organization_id: z.string().uuid().optional(), // Quando informado, o resultado e gravado no contato. Sem isso a verificacao // so aparece na tela e o bounce continua acontecendo no proximo disparo. contact_id: z.string().uuid().optional(), // PoC C: com `permutar: true` e sem `email`, gera candidatos a partir de // nome + dominio do contato e sonda um por um ate achar o entregavel. permutar: z.boolean().optional().default(false), }
  ```
  - Regras cruzadas (refine): “Informe email, ou permutar=true com contact_id”
- **BodySchema** (`supabase/functions/email-writer-bulk/schema.ts`, z.object):
  ```ts
  { // E015: organizacao da tela; ausente usa a padrao do usuario. organization_id: z.string().uuid().optional(), campaign_id: z.string().uuid().optional(), company_ids: z.array(z.string().uuid()).max(LIMITE_POR_LOTE).optional(), // Reescrita individual: o drawer de destinatarios pede UM destinatario por // vez e o texto precisa ser refeito mesmo que ele ja tenha personalizacao. recipient_ids: z .array(z.string().uuid()) .min(1) .max(LIMITE_POR_LOTE) .optional(), template_id: z.string().uuid().optional(), tone: z.enum(TONS_VALIDOS).optional(), instructions: z.string().max(500).optional(), limit: z.number().int().min(1).max(LIMITE_POR_LOTE).optional(), dry_run: z.boolean().optional(), }
  ```
- **CorpoErroDeCliente** (`supabase/functions/error-report/schema.ts`, z.object):
  ```ts
  { message: z .string() .trim() .min(1) .transform((v) => v.slice(0, MAX_MESSAGE)), stack: textoOpcional(MAX_STACK), origem: z.enum(ORIGENS).default("error"), url: textoOpcional(MAX_URL), user_agent: textoOpcional(MAX_UA), // E156: so a origem 'edge' preenche estes tres; a tela manda sempre nulo. edge_function: textoOpcional(120), trace_id: z .string() .nullish() .transform((v) => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test( v.trim(), ) ? v.trim() : null, ), codigo_http: z .number() .int() .min(100) .max(599) .nullish() .transform((v) => (typeof v === "number" ? v : null)), }
  ```
- **uuidOpcional** (`supabase/functions/export-scrape-job/schema.ts`, z.string, encadeia optional, pipe, transform):
  ```ts
  
  ```
- **CorpoExportarJob** (`supabase/functions/export-scrape-job/schema.ts`, z.object, encadeia refine):
  ```ts
  { export_id: uuidOpcional, job_id: uuidOpcional, status: z.enum(["all", "processed", "unprocessed"]).default("all"), }
  ```
  - Regras cruzadas (refine): “Informe job_id (modo criar) ou export_id (modo rebaixar).”
- **PerfilLinkedInSchema** (`supabase/functions/extension-ingest/schema.ts`, z.object):
  ```ts
  { linkedin_url: obrigatorio("linkedin_url").refine((v) => PROTOCOLO.test(v), { message: "Precisa começar com http:// ou https://.", }), full_name: obrigatorio("full_name", 2), headline: livre("headline"), location: livre("location"), about: livre("about"), avatar_url: urlOpcional("avatar_url"), company_name: livre("company_name"), company_linkedin_url: urlOpcional("company_linkedin_url"), company_website: urlOpcional("company_website"), company_industry: livre("company_industry"), company_size: livre("company_size"), captured_at: livre("captured_at"), }
  ```
  - Regras cruzadas (refine): “Precisa começar com http:// ou https://.”
- **CreateJobSchema** (`supabase/functions/gmaps-proxy/index.ts`, z.object):
  ```ts
  { name: z.string().min(1).max(255), keywords: z.array(z.string().min(1).max(200)).min(1).max(20), lang: z.string().min(2).max(5).optional(), zoom: z.number().optional(), lat: z.string().optional(), lon: z.string().optional(), fast_mode: z.boolean().optional(), radius: z.number().optional(), depth: z.number().optional(), email: z.boolean().optional(), max_time: z.number().optional(), proxies: z.array(z.string()).optional(), }
  ```
- **ParametrosAcao** (`supabase/functions/gmaps-proxy/schema.ts`, z.object):
  ```ts
  { action: z.enum([ "list", "create", "delete", "cancel", // E038 (A-087): reenfileira a busca cancelada/falha em `scrape_queue` // depois de limpar o `external_id` (o fornecedor antigo nao manda mais). "retry", "sync-results", "export", "geocode", ]), }
  ```
- **ParametrosId** (`supabase/functions/gmaps-proxy/schema.ts`, z.object):
  ```ts
  { id: z.string().uuid(), }
  ```
- **ParametrosExport** (`supabase/functions/gmaps-proxy/schema.ts`, z.object):
  ```ts
  { id: z.string().uuid(), format: z .string() .transform((v) => v.toLowerCase()) .pipe(z.enum(["csv", "json"])) .default("csv"), }
  ```
- **CorpoSyncResults** (`supabase/functions/gmaps-proxy/schema.ts`, z.object):
  ```ts
  { job_id: z.string().uuid("Invalid job_id"), }
  ```
- **CorpoGeocode** (`supabase/functions/gmaps-proxy/schema.ts`, z.object, encadeia refine):
  ```ts
  { locations: z.array(z.string().min(1).max(300)).max(50).optional(), company_ids: z.array(z.string().uuid()).max(50).optional(), }
  ```
  - Regras cruzadas (refine): “Informe locations ou company_ids”
- **acao** (`supabase/functions/hubspot-sync/schema.ts`, z.string, encadeia default, pipe, transform):
  ```ts
  
  ```
- **CorpoHubspotSync** (`supabase/functions/hubspot-sync/schema.ts`, z.object):
  ```ts
  { org_id: z.string().trim().min(1), company_id: z.string().trim().min(1).optional(), action: acao, }
  ```
- **CorpoReplayDlq** (`supabase/functions/instagram-dlq-replay/schema.ts`, z.object):
  ```ts
  { organization_id: z.string().uuid(), dlq_ids: z.array(z.string().uuid()).max(500).optional(), limit: z.number().int().min(1).max(500).optional(), reason: z.string().min(1).max(200).optional(), }
  ```
- **ParametrosEnfileirar** (`supabase/functions/instagram-enqueue/schema.ts`, z.object, encadeia default):
  ```ts
  { limit: z.number().int().min(1).max(1000).optional(), max_attempts: z.number().int().min(1).max(10).optional(), sla_seconds: z.number().int().min(10).max(3600).optional(), correlation_id: z.string().min(1).max(200).optional(), }
  ```
- **CorpoEnfileirarInstagram** (`supabase/functions/instagram-enqueue/schema.ts`, z.object):
  ```ts
  { target_type: z.enum(["profile", "posts", "hashtag", "comments"]), target_value: z.string().trim().min(1).max(500), organization_id: z.string().uuid().optional(), params: ParametrosEnfileirar, }
  ```
- **CorpoLeadScore** (`supabase/functions/lead-score-ai/schema.ts`, z.object):
  ```ts
  { stakeholder_id: z.string().trim().min(1), }
  ```
- **CorpoDecisores** (`supabase/functions/lusha-decision-makers/schema.ts`, z.object):
  ```ts
  { domains: z.array(z.string().trim().min(1)).min(1), organization_id: z.string().trim().min(1).nullish(), bitrix_card_id: z.string().nullish(), cache_ttl_hours: z.number().optional(), force_refresh: z.boolean().optional(), company_linkedin_url: z.string().nullish(), }
  ```
- **MetadataSchema** (`supabase/functions/lusha-reveal/schema.ts`, z.object):
  ```ts
  { bitrix_card_id: z.string().max(MAX_BITRIX_CARD_ID).nullish(), }
  ```
- **CorpoRevelacao** (`supabase/functions/lusha-reveal/schema.ts`, z.object):
  ```ts
  { requestId: z.string().min(1), // E015: organizacao da tela; ausente usa a padrao do usuario. organization_id: z.string().trim().min(1).optional(), contactIds: z.array(z.string().min(1)).min(1).max(MAX_CONTATOS), revealEmails: z.boolean().default(true), revealPhones: z.boolean().default(true), metadata: MetadataSchema.optional(), }
  ```
- **CorpoBusca** (`supabase/functions/lusha-search/schema.ts`, z.object):
  ```ts
  { company_name: z.string().min(1).max(255), departments: z.array(z.string().min(1).max(100)).min(1).max(10), company_id: z.string().uuid().optional(), organization_id: z.string().uuid().optional(), bitrix_card_id: z.string().optional(), bitrix_user_id: z.string().optional(), session_size: z.number().int().min(1).max(25).default(20), }
  ```
- **CorpoConsultaMcp** (`supabase/functions/mcp-query/schema.ts`, z.object):
  ```ts
  { sql: z.string().optional(), sql_b64: z.string().optional(), limit: z.number().optional(), admin: z .object({ path: z.string().min(1), method: z.string().min(1).optional(), body: z.unknown().optional(), }) .optional(), }
  ```
- **CorpoSchema** (`supabase/functions/message-send/schema.ts`, z.object):
  ```ts
  { channel_id: z.string().uuid(), // E015: organizacao da tela; ausente usa a padrao do usuario. organization_id: z.string().trim().min(1).optional(), to: z.string().min(8, "Informe o telefone com DDD").optional(), body: z .string() .min(1, "Mensagem vazia") .max(LIMITE_TEXTO_WHATSAPP, "Mensagem longa demais"), dedupe_key: z.string().max(200).optional(), campaign_id: z.string().uuid().optional(), recipient_id: z.string().uuid().optional(), }
  ```
- **CorpoColetaDeNoticias** (`supabase/functions/news-signals-collect/schema.ts`, z.object):
  ```ts
  { company_id: z.string().trim().min(1).optional(), organization_id: z.string().trim().min(1).optional(), limite: z.number().optional(), }
  ```
- **CorpoEnriquecerContato** (`supabase/functions/oracle-enrich-contact/schema.ts`, z.object):
  ```ts
  { contact_ids: z.array(z.string().uuid()).min(1).max(50), }
  ```
- **EntradaPullCrm** (`supabase/functions/oracle-pull-crm/schema.ts`, z.object):
  ```ts
  { /** Lista vazia (ou ausente) = varredura dos contatos já pareados. */ contact_ids: z.array(z.string().min(1)).default([]), limite: z .number() .default(LIMITE) .transform((v) => Math.min(Math.max(1, v), LIMITE)), }
  ```
- **EntradaPushCrm** (`supabase/functions/oracle-push-crm/schema.ts`, z.object):
  ```ts
  { contact_ids: z.array(z.string().min(1)).min(1).max(LIMITE_LOTE), /** Ausente, nulo ou em branco viram `null`; o resto vai sem `trim` sobrando. */ crm_company_id: z .string() .nullish() .transform((v) => (typeof v === "string" && v.trim() ? v.trim() : null)), }
  ```
- **EntradaBuscaDecisores** (`supabase/functions/oracle-search-decisors/schema.ts`, z.object):
  ```ts
  { company_name: z.string().min(2).max(200), departments: z.array(z.string().min(1).max(80)).min(1).max(20), organization_id: z.string().uuid(), company_id: z.string().uuid().optional(), session_id: z.string().uuid().optional(), max_per_department: z.number().int().min(1).max(50).default(25), // Aceitos e IGNORADOS: o funil proprio nao usa id de card do Bitrix. Ficam no // contrato so para nao quebrar chamador antigo; nada e gravado a partir deles. bitrix_company_id: z.string().min(1).max(32).optional(), bitrix_user_id: z.string().min(1).max(32).optional(), }
  ```
- **EntradaPipedriveSync** (`supabase/functions/pipedrive-sync/schema.ts`, z.object):
  ```ts
  { org_id: z.string().min(1), company_id: z.string().min(1).optional(), action: z.enum(ACOES).default("push"), }
  ```
- **EntradaAvatar** (`supabase/functions/profile-avatar/schema.ts`, z.discriminatedUnion):
  ```ts
  "action", [ z.object({ action: z.literal("remove") }), z.object({ action: z.literal("upload"), contentType: z.enum(CONTENT_TYPES), base64: z.string().min(1), }), ]
  ```
- **EntradaPrune** (`supabase/functions/prune-job-exports/schema.ts`, z.object):
  ```ts
  { retencao_dias: z .number() .default(RETENCAO_DIAS_PADRAO) .transform((v) => Math.min(Math.max(Math.trunc(v), RETENCAO_DIAS_MIN), RETENCAO_DIAS_MAX), ), dry_run: z.boolean().default(false), }
  ```
- **texto** (`supabase/functions/public-api/schema.ts`, z.string):
  ```ts
  
  ```
- **numero** (`supabase/functions/public-api/schema.ts`, z.number):
  ```ts
  
  ```
- **uuid** (`supabase/functions/public-api/schema.ts`, z.string):
  ```ts
  
  ```
- **lista** (`supabase/functions/public-api/schema.ts`, z.array):
  ```ts
  z.string()
  ```
- **CorpoCompanies** (`supabase/functions/public-api/schema.ts`, z.object):
  ```ts
  { name: z.string().nullish(), sector: texto, location: texto, website: texto, phone: texto, email: texto, /** Texto livre na coluna ("11-50"), não número. */ employees: texto, revenue: numero, cnpj: texto, linkedin_url: texto, instagram_url: texto, description: texto, logo_url: texto, starred: z.boolean().nullish(), lat: numero, lng: numero, }
  ```
- **CorpoDeals** (`supabase/functions/public-api/schema.ts`, z.object):
  ```ts
  { title: z.string().nullish(), description: texto, value: numero, currency: texto, company_id: uuid, stakeholder_id: uuid, expected_close_date: texto, closed_at: texto, priority: texto, tags: lista, position: numero, stage_id: uuid, }
  ```
- **CorpoStakeholders** (`supabase/functions/public-api/schema.ts`, z.object):
  ```ts
  { company_id: uuid, full_name: z.string().nullish(), role: texto, department: texto, seniority: texto, email: texto, phone: texto, linkedin_url: texto, avatar_url: texto, tags: lista, notes: texto, last_contacted_at: texto, }
  ```
- **CorpoAssinaturaDeEvento** (`supabase/functions/public-api/schema.ts`, z.object):
  ```ts
  { url: z .string() .trim() .min(1) .max(2048) .regex( /^https?:\/\/[^\s]+$/i, "Informe uma URL http:// ou https:// pública.", ), table: texto, action: texto, }
  ```
- **CorpoEnvioPush** (`supabase/functions/push-send/schema.ts`, z.object):
  ```ts
  { title: z.string().trim().min(1), body: z.string().trim().min(1), organization_id: z.string().trim().min(1).optional(), user_ids: z.array(z.string().trim().min(1)).optional(), url: z.string().min(1).default("/"), tag: z.string().min(1).default("lux-ia"), }
  ```
- **contagem** (`supabase/functions/qa-ingest-run/schema.ts`, z.number):
  ```ts
  
  ```
- **ExecucaoDeSuite** (`supabase/functions/qa-ingest-run/schema.ts`, z.object):
  ```ts
  { kind: z.enum(TIPOS_DE_SUITE), tests_total: contagem, tests_passed: contagem, tests_failed: contagem, duration_ms: contagem, tests_skipped: z.number().finite().nonnegative().optional(), coverage_pct: z.number().finite().min(0).max(100).nullish(), round: z.number().finite().nullish(), suite: z.string().nullish(), commit_sha: z.string().nullish(), branch: z.string().nullish(), metadata: z.record(z.unknown()).optional(), run_key: z.string().nullish(), }
  ```
- **CorpoRevogarToken** (`supabase/functions/qa-ingest-run/schema.ts`, z.object):
  ```ts
  { id: z.string().uuid().optional(), }
  ```
- **CorpoSalesforceSync** (`supabase/functions/salesforce-sync/schema.ts`, z.object):
  ```ts
  { org_id: z.string().trim().min(1), company_id: z.string().trim().min(1).optional(), action: z.enum(ACOES).default("push"), }
  ```
- **CorpoDisparoAgendado** (`supabase/functions/send-scheduled-reports/schema.ts`, z.object):
  ```ts
  { report_id: z.string().trim().min(1).optional(), }
  ```
- **CorpoAutoTune** (`supabase/functions/sla-auto-tune/schema.ts`, z.object):
  ```ts
  { hours: inteiroPreso(1, 720).default(168), min_drift_pct: inteiroPreso(1, 100).default(20), blocked_threshold: inteiroPreso(1, 30).default(3), }
  ```
- **CorpoSyncEspelho** (`supabase/functions/sync-espelho/schema.ts`, z.object):
  ```ts
  { origem: z.enum(ORIGENS).default("todas"), }
  ```
- **CorpoTechnographics** (`supabase/functions/technographics-detect/schema.ts`, z.object):
  ```ts
  { company_id: z.string().trim().min(1), website_url: z.string().trim().min(1).optional(), organization_id: z.string().trim().min(1).optional(), }
  ```
- **CorpoDlqReplay** (`supabase/functions/web-dlq-replay/schema.ts`, z.object):
  ```ts
  { organization_id: z.string().uuid(), dlq_ids: z.array(z.string().uuid()).max(MAX_DLQ_IDS).optional(), limit: z.number().int().min(1).max(MAX_LIMIT).optional(), reason: z.string().min(1).max(MAX_REASON).optional(), }
  ```
- **CorpoScrapeDiscover** (`supabase/functions/web-scrape-discover/schema.ts`, z.object):
  ```ts
  { url: z .string() .url() .refine((u) => u.startsWith("http://") || u.startsWith("https://"), { message: "URL deve ser http(s)", }), max_paginas: z .number() .int() .min(1) .max(MAX_PAGINAS) .default(PADRAO_MAX_PAGINAS), organization_id: z.string().uuid().optional(), // Simula sem enfileirar: devolve o que seria raspado. dry_run: z.boolean().default(false), }
  ```
  - Regras cruzadas (refine): “URL deve ser http(s)”
- **CorpoScrapeEnqueue** (`supabase/functions/web-scrape-enqueue/schema.ts`, z.object):
  ```ts
  { url: z .string() .url() .refine((u) => u.startsWith("http://") || u.startsWith("https://"), { message: "URL deve ser http(s)", }), formats: z.array(z.enum(FORMATOS)).min(1).max(3).default(["markdown"]), extract_schema: z.record(z.unknown()).optional(), wait_for_ms: z.number().int().min(0).max(MAX_WAIT_FOR_MS).default(0), max_bytes: z .number() .int() .min(MIN_MAX_BYTES) .max(MAX_MAX_BYTES) .default(PADRAO_MAX_BYTES), priority: z.number().int().min(0).max(MAX_PRIORITY).default(0), // SLA opcional (segundos). Se omitido é derivado por heurística no index. sla_seconds: z .number() .int() .min(MIN_SLA_SECONDS) .max(MAX_SLA_SECONDS) .optional(), // Organizacao ativa na tela. Opcional para nao quebrar clientes antigos: sem // ela o comportamento anterior e mantido (org default do usuario). org …
  ```
  - Regras cruzadas (refine): “URL deve ser http(s)”
- **CorpoScrapeExtract** (`supabase/functions/web-scrape-extract/schema.ts`, z.object):
  ```ts
  { task_id: z.string().uuid(), schema: z.record(z.unknown()), instruction: z .string() .min(1) .max(MAX_INSTRUCTION) .default(INSTRUCTION_PADRAO), }
  ```
- **CorpoDisparoWebhook** (`supabase/functions/webhook-dispatcher/schema.ts`, z.object):
  ```ts
  { /** Entrega única (replay manual). Ausente = lote de até 25 pendentes. */ delivery_id: z.string().min(1).optional(), }
  ```
- **CreateWorkflowSchema** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { name: z.string().min(1).max(255), description: z.string().max(1000).optional().default(""), steps: z.array(z.record(z.unknown())).min(1).max(20), config: z.record(z.unknown()).default({}), /** Org alvo; se omitida usa a primeira organização do usuário. */ organization_id: z.string().uuid("Invalid organization_id").optional(), }
  ```
- **RunWorkflowSchema** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { workflow_id: z.string().uuid("Invalid workflow_id"), /** * Etapa 098: recalcula a pontuacao de empresas ja pontuadas. * Padrao `false`: o motor continua pontuando so `ipc_score = 0`, para nao * reprocessar 500 empresas em cada execucao agendada. */ recalculate: z.boolean().optional().default(false), }
  ```
- **ToggleStatusSchema** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { workflow_id: z.string().uuid("Invalid workflow_id"), new_status: z.enum(["active", "paused", "draft"]), }
  ```
- **UpdateScheduleSchema** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { workflow_id: z.string().uuid("Invalid workflow_id"), /** `0` = so pelo botao; `null` = volta ao padrao do motor (360 min). */ schedule_minutes: z .number() .int() .min(0) .max(10080) .refine((m) => m === 0 || m >= 15, { message: "Use 0 (manual) ou pelo menos 15 minutos", }) .nullable(), }
  ```
  - Regras cruzadas (refine): “Use 0 (manual) ou pelo menos 15 minutos”
- **GatilhoEventoSchema** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { event: z.enum(EVENTOS), filtro: z.record(z.string(), z.string()).optional(), }
  ```
- **UpdateTriggersSchema** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { workflow_id: z.string().uuid("Invalid workflow_id"), triggers: z.array(GatilhoEventoSchema).max(MAX_GATILHOS), }
  ```
- **EmitirEventoSchema** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { event: z.enum(EVENTOS), organization_id: z.string().uuid("Invalid organization_id").nullish(), contexto: z .record( z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]), ) .optional(), }
  ```
- **RecalculateSchema** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { organization_id: z.string().uuid("Invalid organization_id"), }
  ```
- **CorpoRetryStep** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { step_id: z.string().trim().min(1), }
  ```
- **CorpoExclusao** (`supabase/functions/workflow-engine/schema.ts`, z.object):
  ```ts
  { workflow_id: z.string().uuid("Valid UUID required"), }
  ```
- **ActionSchema** (`supabase/functions/workflow-engine/schema.ts`, z.enum):
  ```ts
  [ "list", "create", "run", "run-scheduled", "resume", "retry-step", "toggle-status", "update-schedule", "update-triggers", "emitir-evento", "delete", "recalculate-scores", ]
  ```

### F.2 react-hook-form (register/rules)

_nenhum item encontrado_

### F.3 Restrições em inputs HTML (required/min/max/pattern)

| Campo | Restrições | Arquivo |
|---|---|---|
| `editar-empresa-nome` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-cnpj` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-setor` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-localizacao` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-email` | disabled=locked, type=email | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-telefone` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-website` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-linkedin` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-instagram` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-funcionarios` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-faturamento` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `editar-empresa-descricao` | disabled=locked | `src/components/lux/EditCompanyDialog.tsx` |
| `settings-email` | disabled | `src/components/lux/SettingsView.tsx` |
| `settings-new-password` | type=password | `src/components/lux/SettingsView.tsx` |
| `settings-confirm-password` | type=password | `src/components/lux/SettingsView.tsx` |
| `novidade-slug` | disabled=!!editando | `src/components/lux/admin/NovidadesAdminCard.tsx` |
| `id` | type=email | `src/components/lux/auth/EmailInput.tsx` |
| `ext-url` | readOnly | `src/components/lux/integrations/LinkedInExtensionPanel.tsx` |
| `lat-pc` | type=number, min=1, disabled=!isAdmin \|\| !state | `src/components/lux/monitoring/ApiLatencyAlertSettingsCard.tsx` |
| `lat-cons` | type=number, min=1, max=24, disabled=!isAdmin \|\| !state | `src/components/lux/monitoring/ApiLatencyAlertSettingsCard.tsx` |
| `lat-cd` | type=number, min=1, max=168, disabled=!isAdmin \|\| !state | `src/components/lux/monitoring/ApiLatencyAlertSettingsCard.tsx` |
| `lat-er` | type=number, min=1, max=100, disabled=!isAdmin \|\| !state | `src/components/lux/monitoring/ApiLatencyAlertSettingsCard.tsx` |
| `cb-thr` | type=number, min=1, max=100, disabled=!isAdmin | `src/components/lux/monitoring/CircuitBreakerAlertSettingsCard.tsx` |
| `cb-cd` | type=number, min=1, max=1440, disabled=!isAdmin | `src/components/lux/monitoring/CircuitBreakerAlertSettingsCard.tsx` |
| `dlq-pc` | type=number, min=1, disabled=!isAdmin \|\| !state | `src/components/lux/monitoring/DlqAlertSettingsCard.tsx` |
| `dlq-cons` | type=number, min=1, max=24, disabled=!isAdmin \|\| !state | `src/components/lux/monitoring/DlqAlertSettingsCard.tsx` |
| `dlq-cd` | type=number, min=1, max=168, disabled=!isAdmin \|\| !state | `src/components/lux/monitoring/DlqAlertSettingsCard.tsx` |
| `ig-limit` | type=number, min=1, max=200 | `src/components/lux/monitoring/InstagramEnqueuePanel.tsx` |
| `concurrent` | type=number, min=1, max=100 | `src/components/lux/monitoring/OrgRateLimitsView.tsx` |
| `perhour` | type=number, min=1, max=10000 | `src/components/lux/monitoring/OrgRateLimitsView.tsx` |
| `sla-window` | type=number, min=1, max=168 | `src/components/lux/monitoring/SlaAlertSettingsCard.tsx` |
| `sla-breach` | type=number, min=1, max=100, step=0.1 | `src/components/lux/monitoring/SlaAlertSettingsCard.tsx` |
| `sla-sample` | type=number, min=1, max=10000, min | `src/components/lux/monitoring/SlaAlertSettingsCard.tsx` |
| `sla-cooldown` | type=number, min=1, max=168 | `src/components/lux/monitoring/SlaAlertSettingsCard.tsx` |
| `extracao-instrucao` | max | `src/components/lux/monitoring/WebScrapeExtractPanel.tsx` |
| `ws-wait` | type=number, min=0, max=15000 | `src/components/lux/monitoring/WebScrapeView.tsx` |
| `ws-max` | max, type=number, min=1024, max=10 * 1024 * 1024, max | `src/components/lux/monitoring/WebScrapeView.tsx` |
| `alerts-threshold` | type=number, min=1 | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| `alerts-window` | type=number, min=5, max=1440 | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| `alerts-cooldown` | type=number, min=1, max=1440 | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| `audit-from` | type=date | `src/components/lux/settings/AuditLogExportPanel.tsx` |
| `audit-to` | type=date | `src/components/lux/settings/AuditLogExportPanel.tsx` |
| `stream-segredo` | type=password | `src/components/lux/settings/AuditLogStreamPanel.tsx` |
| `dsar-email` | type=email | `src/components/lux/settings/DsarPanel.tsx` |
| `canal-token` | type=password | `src/components/lux/settings/MessageChannelsPanel.tsx` |
| `warmup-start` | type=number, min=1 | `src/components/lux/settings/WarmupPanel.tsx` |
| `warmup-inc` | type=number, min=0 | `src/components/lux/settings/WarmupPanel.tsx` |
| `warmup-max` | max, type=number, min=1, max | `src/components/lux/settings/WarmupPanel.tsx` |
| `warmup-days` | type=number, min=1 | `src/components/lux/settings/WarmupPanel.tsx` |
| `warmup-from` | type=number, min=0, max=23 | `src/components/lux/settings/WarmupPanel.tsx` |
| `warmup-to` | type=number, min=0, max=23 | `src/components/lux/settings/WarmupPanel.tsx` |
| `stk-email` | type=email | `src/components/lux/stakeholders/StakeholderEditDialog.tsx` |

## G. Fórmulas e derivações (como valores são calculados)

### G.1 Colunas calculadas no banco

_nenhum item encontrado_

### G.2 Views (consultas derivadas)

| View | SELECT |
|---|---|
| `oracle_v2_health` | `SELECT organization_id, source, count(*) FILTER (WHERE created_at >= now() - interval '24 hours') AS events_24h, count(*) FILTER (WHERE status = 'error' AND created_at >= now() - interval '24 hours') AS errors_24h, count(*) FILTER (WHERE status = 'success' AND created_at >= now() - interval '24 hour …` |
| `v_sec_definer_anon_grants` | `SELECT n.nspname AS schema_name, p.proname AS function_name, pg_get_function_identity_arguments(p.oid) AS function_args, r.rolname AS grantee_role, 'EXECUTE'::text AS privilege_type, CASE WHEN r.rolname = 'anon'::name THEN '?? CR�TICO'::text WHEN r.rolname = 'authenticated'::name AND p.prosecdef THE …` |
| `v_extensions_audit` | `SELECT e.extname AS extension_name, n.nspname AS "current_schema", e.extversion AS version, CASE n.nspname WHEN 'public'::name THEN '?? Em public - candidata � migra��o para extensions'::text WHEN 'extensions'::name THEN '? J� no schema correto'::text ELSE '?? Outro schema - OK'::text END AS status, …` |
| `deal_lost_reason_stats` | `SELECT d.organization_id, r.id AS lost_reason_id, r.label, r.category, COUNT(*)::int AS deal_count, COALESCE(SUM(d.value), 0) AS total_value FROM public.deals d JOIN public.deal_lost_reasons r ON r.id = d.lost_reason_id JOIN public.deal_stages s ON s.id = d.stage_id AND s.type = 'lost' GROUP BY d.or …` |
| `sales_goal_progress` | `SELECT q.* FROM ( SELECT g.id AS goal_id, g.organization_id, g.owner_id, g.period, g.period_start, g.metric, g.target, CASE g.metric WHEN 'won_value'::text THEN COALESCE(w.total_value, (0)::numeric) WHEN 'won_deals'::text THEN COALESCE(w.deal_count, (0)::numeric) WHEN 'activities'::text THEN COALESC …` |
| `sales_goals_detailed` | `SELECT p.goal_id, p.organization_id, p.owner_id, p.period, p.period_start, p.metric, p.target, p.achieved, p.pct, pr.full_name AS owner_name, g.created_at, g.updated_at, p.achieved_by_currency FROM ((sales_goal_progress p JOIN sales_goals g ON ((g.id = p.goal_id))) LEFT JOIN profiles pr ON ((pr.id = …` |
| `org_leaderboard` | `SELECT q.* FROM ( WITH months AS ( SELECT DISTINCT (date_trunc('month'::text, d.closed_at))::date AS month_start, d.organization_id FROM deals d WHERE ((d.closed_at IS NOT NULL) AND (d.deleted_at IS NULL)) UNION SELECT DISTINCT (date_trunc('month'::text, ac_1.created_at))::date AS date_trunc, ac_1.o …` |
| `satisfaction_stats` | `SELECT s.id AS survey_id, s.organization_id, s.name, s.kind, s.scale_max, s.active, COUNT(r.id) FILTER (WHERE r.responded_at IS NOT NULL) AS responses, ROUND(AVG(r.score) FILTER (WHERE r.responded_at IS NOT NULL)::numeric, 2) AS avg_score, COUNT(r.id) FILTER (WHERE r.responded_at IS NOT NULL AND r.s …` |
| `email_template_stats` | `select t.organization_id, t.category, count(*)::integer as templates, count(*) filter (where t.usage_count > 0)::integer as usados, coalesce(sum(t.usage_count), 0)::integer as usos_totais, max(t.last_used_at) as ultimo_uso from public.email_templates t where t.deleted_at is null group by t.organizat …` |
| `v_lusha_cache_stats` | `SELECT organization_id, count(*) AS total_contacts, count(*) FILTER (WHERE has_email) AS with_email, count(*) FILTER (WHERE has_phone) AS with_phone, count(*) FILTER (WHERE last_enriched_at IS NOT NULL AND last_enriched_at > (now() - ((COALESCE(data_freshness_ttl, 90) \|\| ' days'::text)::interval)) A …` |
| `v_lux_enrichment_health` | `WITH stats AS ( SELECT lusha_contacts.organization_id, count(*) AS total_contacts, count(*) FILTER (WHERE lusha_contacts.enrichment_status = 'enriched'::text) AS cnt_enriched, count(*) FILTER (WHERE lusha_contacts.enrichment_status = 'pending_enrichment'::text) AS cnt_pending, count(*) FILTER (WHERE …` |
| `consentimento_atual` | `select distinct on (organization_id, lower(subject_email), finalidade) organization_id, lower(subject_email) as subject_email, finalidade, status, base_legal, origem, evidencia, company_id, stakeholder_id, created_at as decidido_em, created_by from public.consent_records order by organization_id, lo …` |

### G.3 Funções de cálculo/decisão no código

- **podeVer(id: View)** — `src/components/lux/CommandPalette.tsx`
  ```
  const exigido = VIEW_PERMISSION[id]; return !exigido || can(exigido.entity, exigido.action);
  ```
- **invalidate()** — `src/components/lux/RecycleBinView.tsx`
  ```
  queryClient.invalidateQueries({ queryKey: ["trash", table] }); queryClient.invalidateQueries({ queryKey: [`${table}-list`] }); queryClient.invalidateQueries({ queryKey: [table] });
  ```
- **computeIPC(raw: RawData)** — `src/components/lux/ScrapeResultsView.tsx`
  ```
  let s = 50; if (pickString(raw, ["email"])) s += 15; if (pickString(raw, ["phone"])) s += 10; if (pickString(raw, ["website", "web_site"])) s += 10; const rating = pickString(raw, ["rating"]); if (rating && parseFloat(rating) >= 4) s += 15; return Math.min(s, 100);
  ```
- **valorOr(valor: string)** — `src/components/lux/StakeholderFinderView.tsx`
  ```
  
  ```
- **formatCurrency(v: number, currency = "BRL")** — `src/components/lux/analytics/GoalsTab.tsx`
  ```
  
  ```
- **apply(id: string)** — `src/components/lux/campaigns/EmailTemplatePicker.tsx`
  ```
  const t = templates.find((x) => x.id === id); if (!t) return; const steps: SequenceStep[] = t.sequence && t.sequence.length > 0 ? t.sequence.map((s, i) => ({ ...s, id: s.id || `t${Date.now()}-${i}` })) : [{ id: `t${Date.now()}`, type: "email", label: t.name, subject: t.subject ?? "", body: t.body ?? "" }]; onApply?.(steps); onApplyTemplate?.(t, steps); void markEmailTemplateUsed(t.id);
  ```
- **valorOr(valor: string)** — `src/components/lux/companies/companyListFilters.ts`
  ```
  
  ```
- **formatCurrency(value: number, currency: string)** — `src/components/lux/deals/DealCard.tsx`
  ```
  
  ```
- **generateNonce(bytes = 24)** — `src/components/lux/integrations/AuthUrlConfirmDialog.tsx`
  ```
  const arr = new Uint8Array(bytes); crypto.getRandomValues(arr); return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
  ```
- **apply(p: EnvProfile)** — `src/components/lux/integrations/EnvProfilesPanel.tsx`
  ```
  setActiveId(p.id); onApply(p.redirect_uri, p); toast({ title: `Perfil "${p.name}" aplicado`, description: p.redirect_uri });
  ```
- **gerar()** — `src/components/lux/integrations/LinkedInExtensionPanel.tsx`
  ```
  const nomeLimpo = nome.trim() || "Extensão do Chrome"; const resultado = await createKey.mutateAsync({ name: nomeLimpo, scopes: ["extension"], }); setChaveGerada(resultado.full); toast.success("Chave criada", { description: "Copie agora: ela não é exibida de novo.", });
  ```
- **calculateDuration()** — `src/components/lux/monitoring/JobDetailsSheet.tsx`
  ```
  if (!job?.started_at) return "0s"; const end = job.completed_at ? new Date(job.completed_at) : new Date(); const diff = differenceInSeconds(end, new Date(job.started_at)); if (diff < 60) return `${diff}s`; return `${Math.floor(diff / 60)}m ${diff % 60}s`;
  ```
- **validate()** — `src/components/lux/monitoring/OrgRateLimitsView.tsx`
  ```
  if (concurrent < 1 || concurrent > 100) return "Simultaneidade deve estar entre 1 e 100"; if (perHour < 1 || perHour > 10000) return "Jobs por hora deve estar entre 1 e 10.000"; return null;
  ```
- **computeStatus(snap: SnapshotRow | undefined)** — `src/components/lux/monitoring/VaultCookiesPanel.tsx`
  ```
  if (!snap) { return { label: "Sem dados", icon: ShieldQuestion, badge: "border-muted-foreground/40 text-muted-foreground bg-muted/10", dot: "bg-muted-foreground", desc: "Nenhuma checagem registrada ainda.", }; } if (!snap.vault_available) { return { label: "Vault indisponível", icon: ShieldAlert, badge: "border-destructive/40 text-destructive-text bg-destructive/10", dot: "bg-destructive", desc: snap.error_message ?? "Sem detalhes.", }; } if (snap.is_healthy === false) { return { label: "Não sau …
  ```
- **invalida()** — `src/components/lux/organizations/TeamsSection.tsx`
  ```
  queryClient.invalidateQueries({ queryKey: ["teams", orgId] }); queryClient.invalidateQueries({ queryKey: ["team-members", orgId] });
  ```
- **iniciaisDe(nome: string, email: string)** — `src/components/lux/settings/AvatarUploader.tsx`
  ```
  const base = nome.trim() || email; const partes = base.split(/\s+/).filter(Boolean); if (partes.length === 0) return "?"; if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase(); return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  ```
- **copyGenerated()** — `src/components/lux/settings/RLSDiscoveryView.tsx`
  ```
  try { await navigator.clipboard.writeText(generatedSnippet); toast({ title: "Payload copiado", description: `Cole em RLS_TABLES para ${genTable}` }); } catch { toast({ variant: "destructive", title: "Falha ao copiar" }); }
  ```
- **computeMfaRequired()** — `src/contexts/AuthContext.tsx`
  ```
  try { const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(); if (error || !data) return false; const { currentLevel, nextLevel } = data; return nextLevel === "aal2" && currentLevel !== "aal2"; } catch { return false; }
  ```
- **computeMfaEnrollmentRequired()** — `src/contexts/AuthContext.tsx`
  ```
  try { const [policyResult, factorsResult] = await Promise.all([ supabase.rpc("admin_mfa_policy"), supabase.auth.mfa.listFactors(), ]); const policy = policyResult.error ? ADMIN_MFA_POLICY_OFF : parseAdminMfaPolicy(policyResult.data); if (!policy.enforced || !policy.isAdmin) return false; const factors = factorsResult.error ? [] : factorsResult.data?.all ?? []; return adminMfaEnrollmentRequired({ policy, hasVerifiedFactor: hasVerifiedTotpFactor(factors), }); } catch { return false; }
  ```
- **invalidate()** — `src/hooks/useAccountDeletion.ts`
  ```
  queryClient.invalidateQueries({ queryKey: ["account-deletion-request", user?.id] });
  ```
- **generateKey()** — `src/hooks/useApiKeys.ts`
  ```
  full: string; prefix: string
  ```
- **invalidate(key: string)** — `src/hooks/useAutomationsMonitor.ts`
  ```
  
  ```
- **validarEntrada(input: CompanyReviewInput)** — `src/hooks/useCompanyReviews.ts`
  ```
  const rating = input.rating; if (rating != null && (!Number.isFinite(rating) || rating < 1 || rating > 5)) { throw new Error("A nota precisa estar entre 1 e 5 estrelas."); } return { author_name: input.author_name?.trim() || null, rating: rating == null ? null : Math.round(rating * 10) / 10, comment: input.comment?.trim() || null, };
  ```
- **invalidar()** — `src/hooks/useCompanyReviews.ts`
  ```
  qc.invalidateQueries({ queryKey: ["company-reviews"] });
  ```
- **computeAlerts(snapshots: DbHealthSnapshot[])** — `src/hooks/useDbHealth.ts`
  ```
  if (snapshots.length === 0) return []; const latest = snapshots[0]; const history = snapshots.slice(1); // baseline exclui o ponto atual const alerts: HealthAlert[] = []; // --- Saturação de conexões --- const connBaseline = history.map((s) => s.connection_pct); const connMean = mean(connBaseline); const connSd = stddev(connBaseline); const connThreshold = Math.max(connMean + 2 * connSd, 80); alerts.push({ key: "connections", label: "Conexões", value: `${latest.connection_pct}% (${latest.active_ …
  ```
- **rankBy(rows: LeaderboardRow[], metric: LeaderboardMetric)** — `src/hooks/useLeaderboard.ts`
  ```
  
  ```
- **invalidate()** — `src/hooks/useLostReasons.ts`
  ```
  qc.invalidateQueries({ queryKey: ["deal_lost_reasons", orgId] });
  ```
- **invalidar()** — `src/hooks/useNovidadesAdmin.ts`
  ```
  void queryClient.invalidateQueries({ queryKey: [CHAVE_NOVIDADES_ADMIN] }); // O sino de novidades lê a mesma tabela com outra chave. void queryClient.invalidateQueries({ queryKey: ["changelog_entries"] });
  ```
- **totalDeRegistros(d: ContagemDeRegistros)** — `src/hooks/useOrganizations.ts`
  ```
  
  ```
- **invalidar()** — `src/hooks/usePapeisGlobais.ts`
  ```
  void queryClient.invalidateQueries({ queryKey: [CHAVE_PAPEIS_GLOBAIS] });
  ```
- **canDo(entity: Entity, action: Action)** — `src/hooks/usePermissions.ts`
  ```
  if (!role) return false; const row = byKey.get(`${entity}|${role}`); if (row) return row[FLAG[action]]; return can(role, entity, action);
  ```
- **validarAjustesReaper(input: ReaperAlertSettingsInput,)** — `src/hooks/useReaperAlertSettings.ts`
  ```
  const erros: ReaperAlertSettingsErrors = {}; const checks: Array<[keyof typeof REAPER_SETTINGS_LIMITS, string]> = [ ["consecutive", "Execuções consecutivas"], ["min_dead_per_run", "Mínimo de tarefas mortas"], ["no_run_hours", "Horas sem execução"], ["cooldown_hours", "Intervalo entre alertas"], ]; for (const [campo, rotulo] of checks) { const erro = dentroDaFaixa(input[campo], REAPER_SETTINGS_LIMITS[campo], rotulo); if (erro) erros[campo] = erro; } return erros;
  ```
- **validate(input: WarmupInput)** — `src/hooks/useWarmupProfile.ts`
  ```
  if (!Number.isInteger(input.start_per_day) || input.start_per_day < 1) return "Envios no dia 1 deve ser >= 1."; if (!Number.isInteger(input.daily_increment) || input.daily_increment < 0) return "Incremento diário inválido."; if ( !Number.isInteger(input.max_per_day) || input.max_per_day < input.start_per_day ) return "Teto diário deve ser >= envios do dia 1."; if (!Number.isInteger(input.ramp_days) || input.ramp_days < 1) return "Duração do ramp-up deve ser >= 1 dia."; if (input.allowed_weekdays …
  ```
- **calcularAtribuicao(toques: ToqueDeCampanha[], negocios: NegocioFechado[], modelo: ModeloAtribuicao = "ultimo",)** — `src/lib/attribution.ts`
  ```
  const toquesPorEmpresa = new Map<string, ToqueDeCampanha[]>(); const totalDeToques = new Map<string, number>(); const nomeDaCampanha = new Map<string, string>(); for (const t of toques) { if (!t.companyId || !t.campaignId) continue; if (emMilissegundos(t.em) === null) continue; const lista = toquesPorEmpresa.get(t.companyId); if (lista) lista.push(t); else toquesPorEmpresa.set(t.companyId, [t]); totalDeToques.set(t.campaignId, (totalDeToques.get(t.campaignId) ?? 0) + 1); if (t.campanha) nomeDaCa …
  ```
- **calcularAtribuicaoPorCanal(toques: Toque[], negocios: NegocioFechado[], modelo: ModeloAtribuicao = "ultimo",)** — `src/lib/attribution.ts`
  ```
  const porEmpresa = new Map<string, Toque[]>(); const totalDeToques = new Map<CanalDeToque, number>(); for (const t of toques) { if (!t?.companyId || !t.canal) continue; if (emMilissegundos(t.em) === null) continue; const lista = porEmpresa.get(t.companyId); if (lista) lista.push(t); else porEmpresa.set(t.companyId, [t]); totalDeToques.set(t.canal, (totalDeToques.get(t.canal) ?? 0) + 1); } const acumulado = new Map<CanalDeToque, { receita: number; negocios: Set<string> }>(); let receitaTotal = 0; …
  ```
- **validarArquivoDeAudio(arquivo: { type?: string; size?: number; name?: string })** — `src/lib/audio-ligacao.ts`
  ```
  const tipo = (arquivo.type ?? "").split(";")[0].trim().toLowerCase(); const extensao = (arquivo.name ?? "").toLowerCase().split(".").pop() ?? ""; const mime = MIMES_DE_AUDIO_ACEITOS.includes(tipo) ? tipo : ({ wav: "audio/wav", mp3: "audio/mpeg", ogg: "audio/ogg", opus: "audio/ogg", webm: "audio/webm", m4a: "audio/mp4", mp4: "audio/mp4", aac: "audio/aac", flac: "audio/flac" } as Record<string, string>)[extensao]; if (!mime) return { ok: false, erro: "Formato de áudio não suportado (use wav, mp3, …
  ```
- **kpisDoResumo(dados: Record<string, unknown> | null | undefined,)** — `src/lib/bi-embed.ts`
  ```
  const empresas = objeto(dados?.empresas); const workflows = objeto(dados?.workflows); const campanhas = objeto(dados?.campanhas); const raspagens = objeto(dados?.raspagens); if (!empresas && !workflows && !campanhas && !raspagens) return []; return [ { rotulo: "Empresas", valor: String(inteiro(empresas?.total)), detalhe: `${inteiro(empresas?.enriquecidas)} enriquecidas`, }, { rotulo: "IPC medio", valor: String(inteiro(empresas?.ipc_medio)), detalhe: `${inteiro(empresas?.sem_setor)} sem setor`, } …
  ```
- **calc(base: string, weights: number[])** — `src/lib/cnpj.ts`
  ```
  const sum = base.split("").reduce((acc, d, i) => acc + Number(d) * weights[i], 0); const rest = sum % 11; return rest < 2 ? 0 : 11 - rest;
  ```
- **shouldShowDemoNotice(view: View, isDemoMode: boolean)** — `src/lib/demoViews.ts`
  ```
  
  ```
- **taxa(valor: number, base: number)** — `src/lib/exportAnalyticsXLSX.ts`
  ```
  (base > 0 ? `${Math.round((valor / base) * 100)}%` : "0%");
  ```
- **formatMoney(value: number, currency: string | null | undefined)** — `src/lib/money.ts`
  ```
  const code = normalizeCurrency(currency); const amount = Number.isFinite(value) ? value : 0; try { return amount.toLocaleString("pt-BR", { style: "currency", currency: code, maximumFractionDigits: 0, }); } catch { return `${code} ${amount.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`; }
  ```
- **formatCurrencyTotals(totals: readonly CurrencyTotal[])** — `src/lib/money.ts`
  ```
  return totals.map((t) => formatMoney(t.total, t.currency)).join(" · ");
  ```
- **podeCancelar(status: string | null | undefined)** — `src/lib/monitoringJobStatus.ts`
  ```
  
  ```
- **totaisDoFunil(linhas: EstagioDoFunil[])** — `src/lib/pipeline-funnel.ts`
  ```
  
  ```
- **taxaEngajamento(curtidas: number, comentarios: number, seguidores: number | null | undefined,)** — `src/lib/social-signals.ts`
  ```
  if (!seguidores || seguidores <= 0) return null; const interacoes = Math.max(0, curtidas) + Math.max(0, comentarios); return Math.round((interacoes / seguidores) * 10000) / 100;
  ```
- **totalsForSource(rows: readonly SourceQualityRow[], source: ContactSource,)** — `src/lib/sourceQualityReport.ts`
  ```
  const scoped = rows.filter((row) => row.source === source); const total = scoped.reduce((sum, row) => sum + (row.total ?? 0), 0); const withEmail = scoped.reduce((sum, row) => sum + (row.with_email ?? 0), 0); const brCount = scoped.reduce((sum, row) => sum + (row.br_count ?? 0), 0); const suppressed = scoped.reduce((sum, row) => sum + (row.suppressed ?? 0), 0); return { source, total, with_email: withEmail, br_count: brCount, suppressed, email_rate: rate(withEmail, total), br_rate: rate(brCount, …
  ```
- **generateTraceId()** — `src/lib/utils.ts`
  ```
  return Array.from(crypto.getRandomValues(new Uint8Array(16))) .map(b => b.toString(16).padStart(2, '0')) .join('');
  ```
- **generateSpanId()** — `src/lib/utils.ts`
  ```
  return Array.from(crypto.getRandomValues(new Uint8Array(8))) .map(b => b.toString(16).padStart(2, '0')) .join('');
  ```
- **variaveisAusentes(env: EnvLike)** — `src/lib/validarEnv.ts`
  ```
  return VARIAVEIS_OBRIGATORIAS.filter((nome) => { const valor = env[nome]; return typeof valor !== "string" || valor.trim() === ""; });
  ```
- **validarEnvNaInicializacao(env: EnvLike)** — `src/lib/validarEnv.ts`
  ```
  const ausentes = variaveisAusentes(env); if (ausentes.length === 0) return ausentes; const mensagem = mensagemConfiguracaoAusente(ausentes); console.error("[Configuracao] " + mensagem); const raiz = typeof document !== "undefined" ? document.getElementById("root") : null; if (raiz) { raiz.innerHTML = ""; const caixa = document.createElement("div"); caixa.setAttribute("role", "alert"); caixa.style.cssText = "max-width:44rem;margin:4rem auto;padding:1.5rem;border:1px solid #f0a;" + "border-radius: …
  ```
- **gerarXlsxBytes(abas: XlsxSheet[])** — `src/lib/xlsx.ts`
  ```
  const nomes: string[] = []; const usados = new Set<string>(); for (const [indice, aba] of abas.entries()) { let nome = nomeAbaValido(aba.nome, indice); let sufixo = 2; while (usados.has(nome.toLowerCase())) { const marca = ` (${sufixo++})`; nome = `${nome.slice(0, 31 - marca.length)}${marca}`; } usados.add(nome.toLowerCase()); nomes.push(nome); } const entradas: Entrada[] = []; const total = abas.length; const overrides = abas .map( (_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml …
  ```
- **gerarXlsx(abas: XlsxSheet[])** — `src/lib/xlsx.ts`
  ```
  const bytes = gerarXlsxBytes(abas); const buffer = new ArrayBuffer(bytes.length); new Uint8Array(buffer).set(bytes); return new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", });
  ```
- **taxaDeAcerto(resumo: Pick<ResumoDeCusto, "hits" | "runs">)** — `src/lib/api/enrichmentCost.ts`
  ```
  if (!resumo.runs || resumo.runs <= 0) return 0; return Math.round((resumo.hits / resumo.runs) * 100);
  ```
- **totalEstimado(resumos: readonly Pick<ResumoDeCusto, "cost_estimated">[])** — `src/lib/api/enrichmentCost.ts`
  ```
  return resumos.reduce((soma, r) => soma + (Number(r.cost_estimated) || 0), 0);
  ```
- **buscarPrecosDeProvider()** — `src/lib/api/enrichmentCost.ts`
  ```
  const { data, error } = await supabase .from("enrichment_provider_pricing") .select("provider, capability, unit_cost_usd, notes") .order("provider"); if (error) throw new Error(error.message); return (data ?? []).map((row) => ({ provider: String(row.provider), capability: row.capability as CapacidadeDeCusto, unit_cost_usd: Number(row.unit_cost_usd ?? 0), notes: row.notes ?? null, }));
  ```
- **salvarPrecoDeProvider(organizationId: string, preco: Pick<PrecoDeProvider, "provider" | "capability" | "unit_cost_usd">,)** — `src/lib/api/enrichmentCost.ts`
  ```
  const { error } = await supabase .from("enrichment_provider_pricing") .upsert( { organization_id: organizationId, provider: preco.provider, capability: preco.capability, unit_cost_usd: preco.unit_cost_usd, }, { onConflict: "organization_id,provider,capability" }, ); if (error) throw new Error(error.message);
  ```
- **podeTentarDeNovo(job: Pick<ExecucaoCancelavel, "source">,)** — `src/lib/api/execucoes.ts`
  ```
  return job.source === FONTE_COM_CANCELAMENTO_REMOTO;
  ```
- **cancelJob(id: string)** — `src/lib/api/gmaps.ts`
  ```
  await callProxy("cancel", { method: "DELETE" }, { id });
  ```
- **computePeriodStats(rows: AlertHistoryPoint[])** — `src/lib/dlq/aggregations.ts`
  ```
  if (rows.length === 0) return null; const pendings = rows.map((h) => h.pending_items); const total = pendings.reduce((a, b) => a + b, 0); const notified = rows.reduce((a, h) => a + h.admins_notified, 0); return { count: rows.length, avg: Math.round(total / rows.length), peak: Math.max(...pendings), notified, };
  ```
- **computeDailyFrequency(rows: AlertHistoryPoint[])** — `src/lib/dlq/aggregations.ts`
  ```
  if (rows.length === 0) return []; const byDay = new Map<string, number>(); for (const h of rows) { const d = new Date(h.triggered_at); const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String( d.getDate(), ).padStart(2, "0")}`; byDay.set(key, (byDay.get(key) ?? 0) + 1); } return Array.from(byDay.entries()) .sort(([a], [b]) => a.localeCompare(b)) .map(([key, count]) => { const [, mm, dd] = key.split("-"); return { day: `${dd}/${mm}`, count }; });
  ```
- **computePeriodDelta(rows: TrendPoint[], rangeHours: number, nowMs: number,)** — `src/lib/dlq/aggregations.ts`
  ```
  if (rows.length < 2) return null; const cutoff = nowMs - rangeHours * 3600_000; const cur: number[] = []; const prev: number[] = []; for (const p of rows) { const val = Number(p.pending_items); if (new Date(p.captured_at).getTime() >= cutoff) cur.push(val); else prev.push(val); } if (cur.length === 0 || prev.length === 0) return null; const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length; const curAvg = avg(cur); const prevAvg = avg(prev); const diff = curAvg - prevAvg; const p …
  ```
- **computeAlertDots(alerts: AlertDotSource[], trendData: TrendChartPoint[], rangeHours: number, nowMs: number,)** — `src/lib/dlq/aggregations.ts`
  ```
  if (trendData.length === 0) return []; const rangeStart = nowMs - rangeHours * 3600_000; return alerts .filter((a) => new Date(a.triggered_at).getTime() >= rangeStart) .map((a) => { const at = new Date(a.triggered_at).getTime(); const nearest = trendData.reduce((best, cur) => Math.abs(cur.ts - at) < Math.abs(best.ts - at) ? cur : best, ); return { ...a, x: nearest.t, y: nearest.pending, }; });
  ```
- **scorePolicy(successRate: number, dlqRate: number, slaBreachRate: number, weights: TuningWeights = DEFAULT_WEIGHTS,)** — `src/lib/resilience/autotune.ts`
  ```
  const s = weights.success * successRate + weights.dlq * (1 - dlqRate) + weights.slaBreach * (1 - slaBreachRate); return clamp01(s);
  ```
- **severityRank(s: GapSeverity)** — `src/lib/resilience/report.ts`
  ```
  return s === "critical" ? 3 : s === "warning" ? 2 : 1;
  ```
- **generateScenarios(config: ScenarioGridConfig = {})** — `src/lib/resilience/scenarios.ts`
  ```
  const grid = { ...DEFAULT_GRID, ...config }; const scenarios: ScenarioSpec[] = []; for (const fault of grid.faults) { for (const failureRate of grid.failureRates) { for (const latencyMs of grid.latenciesMs) { for (const slaSecs of grid.slasSecs) { scenarios.push({ id: `${fault}|fr${failureRate}|lat${latencyMs}|sla${slaSecs}`, fault, failureRate, latencyMs, slaSecs, retryAfterSecs: fault === "rate_limit" ? 60 : undefined, }); } } } } return scenarios;
  ```
- **validateCampaign(data: { name: string; prospects: number })** — `src/lib/schemas/campaign.ts`
  ```
  const result = campaignSchema.safeParse(data); if (result.success) return { success: true as const, data: result.data }; const errors: Record<string, string> = {}; for (const issue of result.error.issues) { const key = issue.path[0]; if (typeof key === "string" && !errors[key]) errors[key] = issue.message; } return { success: false as const, errors };
  ```
- **validateCompany(data: CompanyFormData)** — `src/lib/schemas/company.ts`
  ```
  success: true; data: CompanyFormData
  ```
- **validateScrapeJob(data: ScrapeJobFormData)** — `src/lib/schemas/scrapeJob.ts`
  ```
  const result = scrapeJobSchema.safeParse(data); if (result.success) return { success: true as const, data: result.data }; const errors: Record<string, string> = {}; for (const issue of result.error.issues) { const key = issue.path[0]; if (typeof key === "string" && !errors[key]) errors[key] = issue.message; } return { success: false as const, errors };
  ```
- **aplicarFiltroNoGatilho(gatilhos: GatilhoDeWorkflow[], evento: EventoDeWorkflow, valor: string,)** — `src/lib/workflows/eventos.ts`
  ```
  const opcoes = FILTROS_DE_EVENTO[evento]; if (!opcoes) return gatilhos; return gatilhos.map((g) => { if (g.event !== evento) return g; const filtro = { ...g.filtro }; if (valor === TODOS_OS_VALORES) delete filtro[opcoes.chave]; else filtro[opcoes.chave] = valor; return { ...g, filtro }; });
  ```
- **validarApifyRun(bruto: unknown, operacao: string)** — `supabase/functions/_shared/apify-gateway.ts`
  ```
  const envelope = exigirObjeto(bruto, "apify-gateway", operacao); const run = exigirObjeto(envelope.data, "apify-gateway", `${operacao}.data`); return { id: exigirTexto(run, "id", "apify-gateway", operacao), actId: exigirTexto(run, "actId", "apify-gateway", operacao), status: exigirUmDe(run, "status", APIFY_STATUS, "apify-gateway", operacao), defaultDatasetId: exigirTexto(run, "defaultDatasetId", "apify-gateway", operacao), startedAt: exigirTexto(run, "startedAt", "apify-gateway", operacao), fini …
  ```
- **escaparValor(v: string)** — `supabase/functions/_shared/audit-stream-format.ts`
  ```
  return v.replace(/\\/g, "\\\\").replace(/=/g, "\\=").replace(/[\r\n]+/g, " ");
  ```
- **invalidateClosedCache(serviceName: string)** — `supabase/functions/_shared/circuit-breaker.ts`
  ```
  closedCache.delete(serviceName);
  ```
- **calc(base: string, weights: number[])** — `supabase/functions/_shared/company-validation.ts`
  ```
  const sum = base .split("") .reduce((acc, d, i) => acc + Number(d) * weights[i], 0); const rest = sum % 11; return rest < 2 ? 0 : 11 - rest;
  ```
- **validateCompanyPayload(body: Record<string, unknown>,)** — `supabase/functions/_shared/company-validation.ts`
  ```
  const erros: string[] = []; const texto = (campo: string): string | null => { const v = body[campo]; if (v === undefined || v === null) return null; return typeof v === "string" ? v : null; }; const cnpj = texto("cnpj"); if (cnpj !== null && cnpj.trim() !== "" && !isValidCnpj(cnpj)) { erros.push("cnpj invalido: envie os 14 digitos de um CNPJ real"); } const email = texto("email"); if (email !== null && email.trim() !== "" && !EMAIL_RE.test(email.trim())) { erros.push("email invalido"); } for (co …
  ```
- **valorNoCaminho(raiz: unknown, path?: ReadonlyArray<string | number>,)** — `supabase/functions/_shared/contrato.ts`
  ```
  existe: boolean; valor: unknown
  ```
- **validarAudio(mime: string | undefined, base64: string | undefined)** — `supabase/functions/_shared/conversation-intel-core.ts`
  ```
  if (!base64 || base64.trim().length === 0) return { ok: false, erro: "audio_base64 vazio" }; const tipo = (mime ?? "").split(";")[0].trim().toLowerCase(); const format = FORMATOS_DE_AUDIO[tipo]; if (!format) { return { ok: false, erro: `audio_mime nao suportado: ${tipo || "(vazio)"}. Use um destes: ${Object.keys(FORMATOS_DE_AUDIO).join(", ")}`, }; } const limpo = base64.replace(/\s+/g, ""); if (!/^[A-Za-z0-9+/=]+$/.test(limpo)) return { ok: false, erro: "audio_base64 invalido (nao e base64)" }; …
  ```
- **calcularTalkRatio(segmentos: SegmentoTranscricao[])** — `supabase/functions/_shared/conversation-intel-core.ts`
  ```
  let vendedor = 0; let cliente = 0; for (const s of segmentos) { const peso = s.text.trim().length; if (s.speaker === "vendedor") vendedor += peso; else if (s.speaker === "cliente") cliente += peso; } if (vendedor === 0 || cliente === 0) return null; return normalizarTalkRatio(vendedor, cliente);
  ```
- **gerarCandidatos(entrada: NomeParaPermutar, opts: { max?: number } = {},)** — `supabase/functions/_shared/email-permutator.ts`
  ```
  const max = opts.max ?? 6; if (!entrada.nomeCompleto || !entrada.dominio) return []; const partes = separarNome(entrada.nomeCompleto); if (!partes) return []; const dominio = normalizarDominio(entrada.dominio); if (!dominio) return []; // PADROES_PT primeiro porque o publico do LUX e empresa brasileira; os // padroes EN que nao coincidem ja estao representados nele. const vistos = new Set<string>(); const saida: string[] = []; for (const padrao of [...PADROES_PT, ...PADROES_EN]) { const local = …
  ```
- **precoPorChamada(precos: readonly TabelaDePrecos[], provider: string, capacidade: CapacidadeDeEnriquecimento,)** — `supabase/functions/_shared/enrichment-waterfall.ts`
  ```
  const exato = precos.find((p) => p.provider === provider && p.capability === capacidade); if (exato) return exato.unit_cost_usd; const ambos = precos.find((p) => p.provider === provider && p.capability === "both"); return ambos ? ambos.unit_cost_usd : 0;
  ```
- **computeBackoff(attempt: number, baseMs: number, capMs: number, retryAfterMs?: number, rand: ()** — `supabase/functions/_shared/hiker-client.ts`
  ```
  number = Math.random,
  ```
- **computeConfigHash(input: ConfigHashInput)** — `supabase/functions/_shared/instagram-config-hash.ts`
  ```
  return sha256Hex(canonicalizeConfig(input));
  ```
- **scoreLead(source: string, ident: LeadIdentity)** — `supabase/functions/_shared/lead-identity.ts`
  ```
  return (SOURCE_RANK[source] ?? 0) * 100 + (ident.publicId ? 10 : 0) + (ident.title ? 1 : 0);
  ```
- **emailValido(email: string | null | undefined)** — `supabase/functions/_shared/lista-destinatarios.ts`
  ```
  if (!email) return false; return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  ```
- **assertValidDepartments(en: readonly string[])** — `supabase/functions/_shared/lusha-departments.ts`
  ```
  const bad = en.filter((d) => !LUSHA_DEPARTMENTS.includes(d)); if (bad.length > 0) { throw new Error( `departamento inválido para a Lusha: ${bad.join(", ")}. ` + `Válidos: ${LUSHA_DEPARTMENTS.join(", ")}`, ); }
  ```
- **urlFeedGoogleNews(consulta: string)** — `supabase/functions/_shared/news-signals.ts`
  ```
  const params = new URLSearchParams({ q: consulta, hl: "pt-BR", gl: "BR", ceid: "BR:pt-419", }); return `https://news.google.com/rss/search?${params.toString()}`;
  ```
- **podeSincronizarConta(conta: ContaDeEmail | null, userId: string, orgIdsAdministradas: readonly string[],)** — `supabase/functions/_shared/permissao-conta-email.ts`
  ```
  if (!conta) { // A RLS de SELECT já esconde conta de outra organização: nada encontrado // significa "não é sua". return { permitido: false, erro: "conta_nao_encontrada" }; } if (conta.scope_type === "organization") { return conta.organization_id && orgIdsAdministradas.includes(conta.organization_id) ? { permitido: true } : { permitido: false, erro: "apenas_admin_da_organizacao" }; } return conta.user_id === userId ? { permitido: true } : { permitido: false, erro: "conta_de_outro_usuario" };
  ```
- **podeConsultarPlaces(supabase: RpcCapableClient, { organizationId, userId }: ConsultaPlacesInput,)** — `supabase/functions/_shared/places-orcamento.ts`
  ```
  return checkFunctionRateLimit(supabase, { functionName: FUNCAO_CONTADOR_PLACES, organizationId: organizationId ?? null, userId: userId ?? null, limitPerHour: LIMITE_CONSULTAS_PLACES_POR_HORA, });
  ```
- **validarCriacaoUsuarioScim(body: unknown)** — `supabase/functions/_shared/scim-core.ts`
  ```
  const raiz = objetoJson(body); if (!raiz) return { ok: false, detalhe: "Payload deve ser um objeto JSON" }; if (raiz.emails !== undefined) { if (!Array.isArray(raiz.emails)) return { ok: false, detalhe: "emails deve ser uma lista" }; for (const item of raiz.emails) { const email = objetoJson(item); if (!email) return { ok: false, detalhe: "emails[i] deve ser um objeto" }; if (email.value !== undefined && typeof email.value !== "string") { return { ok: false, detalhe: "emails[i].value deve ser te …
  ```
- **validarAtualizacaoUsuarioScim(body: unknown,)** — `supabase/functions/_shared/scim-core.ts`
  ```
  const raiz = objetoJson(body); if (!raiz) return { ok: false, detalhe: "Payload deve ser um objeto JSON" }; if (raiz.active !== undefined && typeof raiz.active !== "boolean") { return { ok: false, detalhe: "active deve ser booleano" }; } if (raiz.externalId !== undefined && typeof raiz.externalId !== "string") { return { ok: false, detalhe: "externalId deve ser texto" }; } const valor: AtualizacaoUsuarioScim = {}; if (typeof raiz.active === "boolean") valor.active = raiz.active; if (typeof raiz. …
  ```
- **validarOperacoesPatch(body: unknown)** — `supabase/functions/_shared/scim-core.ts`
  ```
  const raiz = objetoJson(body); if (!raiz) return { ok: false, detalhe: "Payload deve ser um objeto JSON" }; if (raiz.Operations === undefined) return { ok: false, detalhe: "Operations obrigatorio" }; if (!Array.isArray(raiz.Operations)) { return { ok: false, detalhe: "Operations deve ser uma lista" }; } for (const item of raiz.Operations) { const op = objetoJson(item); if (!op) return { ok: false, detalhe: "Operations[i] deve ser um objeto" }; if (op.op !== undefined) { if (typeof op.op !== "str …
  ```
- **fusoValido(timeZone: string | null | undefined)** — `supabase/functions/_shared/send-window.ts`
  ```
  if (!timeZone) return FUSO_PADRAO; try { new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date()); return timeZone; } catch { return FUSO_PADRAO; }
  ```
- **valor(tipo: string)** — `supabase/functions/_shared/send-window.ts`
  ```
  Number(partes.find((p) => p.type === tipo)?.value ?? 0);
  ```
- **generateTraceId()** — `supabase/functions/_shared/tracing.ts`
  ```
  return Array.from(crypto.getRandomValues(new Uint8Array(16))) .map(b => b.toString(16).padStart(2, '0')) .join('');
  ```
- **generateSpanId()** — `supabase/functions/_shared/tracing.ts`
  ```
  return Array.from(crypto.getRandomValues(new Uint8Array(8))) .map(b => b.toString(16).padStart(2, '0')) .join('');
  ```
- **canTransitionScrapeJob(current: ScrapeJobStatus, event: string)** — `supabase/functions/_shared/domain/scrape-job-machine.ts`
  ```
  const state = ScrapeJobStateMachine.states[current]; if (!state) return false; return !!state.on[event];
  ```
- **podeGravar(atual: ScrapeJobStatus | null | undefined, evento: string,)** — `supabase/functions/_shared/domain/scrape-job-machine.ts`
  ```
  if (!atual) return true; return canTransitionScrapeJob(atual, evento);
  ```
- **calculateIPCScore(company: CompanyData, criteria?: IPCHittingCriteria | unknown,)** — `supabase/functions/_shared/domain/ipc/scoring.ts`
  ```
  // Etapa 093: a tela grava `criteria` como lista de criterios; aqui ele e // traduzido para o objeto que o calculo usa, com os pesos da etapa 096. const normalizado = normalizarCriterios(criteria); // 1. Aderencia ao perfil ideal (setor, local, funcionarios, faturamento, // presenca online), ponderada pelos pesos da tela. let score = normalizado ? pontuarPerfil(company, normalizado) : 50; // 2. Sinais de contato if (company.email) score += 15; if (company.phone) score += 10; if (company.website …
  ```
- **shouldInjectChaos(taskId: string, rate = 0.01)** — `supabase/functions/_shared/web-scrape/chaos.ts`
  ```
  if (!taskId || rate <= 0) return false; if (rate >= 1) return true; const seed = hashString(`chaos|${taskId}`); return mulberry32(seed)() < rate;
  ```
- **cancel(motivo)** — `supabase/functions/ai-agent/index.ts`
  ```
  void leitor.cancel(motivo);
  ```
- **tokenValido(admin: SupabaseClient, conta: Conta,)** — `supabase/functions/calendar-sync/index.ts`
  ```
  const expira = conta.expires_at ? new Date(conta.expires_at).getTime() : 0; if (expira > Date.now() + 30_000 && conta.access_token) return conta.access_token; if (!conta.refresh_token) throw new Error("Conta sem refresh token; reconecte"); const google = conta.provider === "gmail"; const tokenUrl = google ? "https://oauth2.googleapis.com/token" : "https://login.microsoftonline.com/common/oauth2/v2.0/token"; const clientId = Deno.env.get(google ? "GOOGLE_OAUTH_CLIENT_ID" : "MS_OAUTH_CLIENT_ID") ? …
  ```
- **calc(base: string, weights: number[])** — `supabase/functions/cnpj-enrich/index.ts`
  ```
  const sum = base.split("").reduce((acc, d, i) => acc + Number(d) * weights[i], 0); const rest = sum % 11; return rest < 2 ? 0 : 11 - rest;
  ```
- **totalRevelado(revelados: RevealedContact[])** — `supabase/functions/lusha-reveal/resposta-da-lusha.ts`
  ```
  return revelados.filter((r) => !r.error).length;
  ```
- **buscarFeed(consulta: ConsultaNoticia)** — `supabase/functions/news-signals-collect/index.ts`
  ```
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), TIMEOUT_FETCH_MS); try { const resp = await fetch(urlFeedGoogleNews(consulta.consulta), { signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 (compatible; LUX-NewsSignals/1.0)", Accept: "application/rss+xml, application/xml;q=0.9, */*;q=0.8", }, redirect: "follow", }); if (!resp.ok) return []; const xml = await resp.text(); return extrairSinais(xml, consulta, { janelaDias: JANELA_DIAS }); } catch { return []; …
  ```
- **lerPrecosDeEnriquecimento(admin: SupabaseClient, organizationId: string, logger: OracleLogger,)** — `supabase/functions/oracle-enrich-contact/index.ts`
  ```
  const { data, error } = await admin .from("enrichment_provider_pricing") .select("provider, capability, unit_cost_usd") .eq("organization_id", organizationId); if (error) { await logger.log({ step: "read_pricing", status: "degraded", level: "warn", message: "tabela de precos de enriquecimento indisponivel", errorDetail: error.message, metadata: { organization_id: organizationId }, }); return []; } return (data ?? []).map((row) => ({ provider: String(row.provider), capability: row.capability as T …
  ```
- **validatePayload(table: AllowedTable, body: Record<string, unknown>)** — `supabase/functions/public-api/index.ts`
  ```
  return table === "companies" ? validateCompanyPayload(body) : [];
  ```
- **validationError(erros: string[], versao: VersaoContrato, fields: ErroDeCampo[],)** — `supabase/functions/public-api/index.ts`
  ```
  return respostaDeValidacaoCompat({ versao, politica: POLITICA_CONTRATO, fields, headers: corsHeaders, escopo: "public-api", legado: () => ({ status: 400, body: { error: "Payload invalido", details: erros }, }), });
  ```
- **taxa(parte: number, todo: number)** — `supabase/functions/public-api/reports.ts`
  ```
  if (todo <= 0) return 0; return Math.round((parte / todo) * 1000) / 10;
  ```
- **gerarRelatorio(client: SupabaseClient, nome: Relatorio, orgColuna: "organization_id" | "user_id", orgValor: string,)** — `supabase/functions/public-api/reports.ts`
  ```
  const empresas = nome === "sectors" || nome === "sources" || nome === "summary" ? await lerTudo(client, "companies", COLUNAS.companies, orgColuna, orgValor) : { linhas: [] as Linha[], erro: null }; const campanhas = nome === "funnel" || nome === "campaigns" || nome === "summary" ? await lerTudo(client, "campaigns", COLUNAS.campaigns, orgColuna, orgValor) : { linhas: [] as Linha[], erro: null }; const raspagens = nome === "scrapes" || nome === "summary" ? await lerTudo(client, "scrape_jobs", COLU …
  ```
- **filtroValido(valor: unknown)** — `supabase/functions/workflow-engine/eventos.ts`
  ```
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return {}; const filtro: Record<string, string> = {}; for (const [chave, bruto] of Object.entries(valor as Record<string, unknown>)) { if (!chave) continue; if (typeof bruto !== "string" && typeof bruto !== "number" && typeof bruto !== "boolean") continue; filtro[chave] = String(bruto); } return filtro;
  ```

### G.4 Percentuais e multiplicadores no código

| Trecho | Arquivo |
|---|---|
| `// --coverage). Medido em 2026-12-02 na main: statements 57.45%,` | `vitest.config.ts` |
| `// 70% em tudo e NUNCA era cobrado: o CI rodava `npm run test` (sem` | `vitest.config.ts` |
| `// branches 47.27%, functions 48%, lines 60.43% — ligar 70% deixaria o` | `vitest.config.ts` |
| `transition={{ delay: i * 0.07 + 0.1, type: "spring" as const, stiffness: 400, damping: 15 }}` | `src/components/lux/ActivityFeed.tsx` |
| `transition={{ delay: i * 0.07 + 0.15, type: "spring" as const, stiffness: 300, damping: 20 }}` | `src/components/lux/ActivityFeed.tsx` |
| `transition={{ delay: i * 0.07, duration: 0.35 }}` | `src/components/lux/ActivityFeed.tsx` |
| `transition={{ delay: i * 0.08, duration: 0.3 }}` | `src/components/lux/AutomationsList.tsx` |
| `transition={{ duration: 1, delay: 0.2 + i * 0.1, ease: "easeOut" }}` | `src/components/lux/AutomationsList.tsx` |
| `transition={{ delay: i * 0.06 }}` | `src/components/lux/CampaignsView.tsx` |
| `transition={{ delay: i * 0.03, duration: 0.2 }}` | `src/components/lux/CompanyFilters.tsx` |
| `delay: i * 0.01,` | `src/components/lux/CompanyTable.tsx` |
| `transition={{ delay: 0.15 + idx * 0.1, duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}` | `src/components/lux/DashboardView.tsx` |
| `transition={{ delay: Math.min(i * 0.02, 0.3) }}` | `src/components/lux/EmailSuppressionsView.tsx` |
| `transition={{ delay: 0.3 + i * 0.1, ease: "easeOut" }}` | `src/components/lux/EmptyState.tsx` |
| `transition={{ duration: 3, repeat: Infinity, delay: j * 0.8, ease: "easeInOut" }}` | `src/components/lux/EmptyState.tsx` |
| `transition={{ delay: 0.3 + i * 0.15 }}` | `src/components/lux/EnrichmentFunnel.tsx` |
| `transition={{ duration: 0.8, delay: 0.2 + i * 0.15, ease: "easeOut" }}` | `src/components/lux/EnrichmentFunnel.tsx` |
| `transition={{ delay: Math.min(i * 0.015, 0.3) }}` | `src/components/lux/EspelhoView.tsx` |
| `transition={{ delay: i * 0.03 }}` | `src/components/lux/GmapsScraperView.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/lux/ICPConfigView.tsx` |
| `transition={{ delay: i * 0.03 }}` | `src/components/lux/IntentSignalsView.tsx` |
| `transition={{ delay: gi * 0.08 }}` | `src/components/lux/KeyboardShortcutsDialog.tsx` |
| `transition={{ delay: 0.3 + i * 0.08, duration: 0.35, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}` | `src/components/lux/QuickActions.tsx` |
| `transition={{ delay: Math.min(i * 0.02, 0.3) }}` | `src/components/lux/ScrapeResultsView.tsx` |
| `// entre 0 e 15%, e ainda vinha com a seta para baixo. O rotulo agora` | `src/components/lux/StatsGrid.tsx` |
| `transition={{ delay: i * 0.05, duration: 0.5 }}` | `src/components/lux/analytics/PipelineFunnelCard.tsx` |
| `const baseO = Math.random() * 0.35 + 0.1;` | `src/components/lux/auth/FloatingParticles.tsx` |
| `dx: (Math.random() - 0.5) * 0.25,` | `src/components/lux/auth/FloatingParticles.tsx` |
| `dy: (Math.random() - 0.5) * 0.25,` | `src/components/lux/auth/FloatingParticles.tsx` |
| `p.o += (p.baseO - p.o) * 0.05;` | `src/components/lux/auth/FloatingParticles.tsx` |
| `ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);` | `src/components/lux/auth/GoldConfetti.tsx` |
| `transition={{ duration: 0.3, delay: i * 0.05, ease: "easeOut" }}` | `src/components/lux/auth/PasswordStrengthMeter.tsx` |
| `transition={{ delay: index * 0.02 }}` | `src/components/lux/companies/CompanyTableRow.tsx` |
| `transition={{ delay: i * 0.04 }}` | `src/components/lux/company-detail/tabs/ConsentTab.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/lux/company-detail/tabs/ContactsTab.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/lux/company-detail/tabs/SignalsTab.tsx` |
| `transition={{ delay: i * 0.04 }}` | `src/components/lux/company-detail/tabs/TimelineTab.tsx` |
| `transition={{ duration: 0.15, delay: Math.min(idx * 0.015, 0.2) }}` | `src/components/lux/integrations/EmailAccountsAuditPanel.tsx` |
| `border-radius: 50%;` | `src/components/lux/map/MarkerClusterLayer.tsx` |
| `Quando habilitado, o worker injeta 1% de falhas sintéticas (rate limit, unavailable, timeout)` | `src/components/lux/monitoring/ChaosEngineeringPanel.tsx` |
| `* Filas com meta inatingível: p95 acima do SLA configurado. Tolerância de 5%` | `src/components/lux/monitoring/SlaHistoryCard.tsx` |
| `Mais de 5% dos itens estouram o prazo por definição — aplicar a recomendação` | `src/components/lux/monitoring/SlaHistoryCard.tsx` |
| `* Avalia um agendamento contra o relógio. Tolerância de 50% da cadência com` | `src/components/lux/monitoring/cronFreshness.ts` |
| `* definição, mais de 5% dos itens da fila estouram o prazo — é um alvo` | `src/components/lux/monitoring/slaRiskAnalysis.ts` |
| `delay: Math.random() * 0.5,` | `src/components/lux/onboarding/ConfettiEffect.tsx` |
| `transition={{ delay: index * 0.03 }}` | `src/components/lux/organizations/MemberRow.tsx` |
| `transition={{ delay: index * 0.03 }}` | `src/components/lux/stakeholders/StakeholderCard.tsx` |
| `transition={{ delay: index * 0.02 }}` | `src/components/lux/stakeholders/StakeholderListRow.tsx` |
| `transition={{ delay: index * 0.06 }}` | `src/components/lux/workflows/WorkflowCard.tsx` |
| `* (reduz ~66% das queries vs. o polling anterior de 10s sem perda` | `src/hooks/useCircuitBreakers.ts` |
| `if (Math.abs(deltaX) > threshold && deltaY < Math.abs(deltaX) * 0.7) {` | `src/hooks/useSwipeGesture.ts` |
| `* da esfera perfeita é de ~0,3%, desprezível para o caso.` | `src/lib/geo.ts` |
| `* respeitar 100% das políticas RLS (isolamento multi-tenant por organização).` | `src/lib/mcp/supabase.ts` |
| `/** +2pp em success OU −5% em p95 ⇒ improved; inverso ⇒ regressed. */` | `src/lib/resilience/compareReport.ts` |
| `* - backoff exponencial com jitter (base 5s, cap 300s, 20% jitter)` | `src/lib/resilience/simulator.ts` |
| `* ↑ pass rate 51%→58%, ↓ warnings 121→87 vs. baseline (30/3600/5). */` | `src/lib/resilience/simulator.ts` |
| `// e devolvia 401 "unauthorized" em 100% dos cliques.` | `supabase/functions/_shared/acesso-cron-ou-admin.ts` |
| `// aceita sem consultar o banco. Reduz load em ~80% em cenário de carga` | `supabase/functions/_shared/circuit-breaker.ts` |
| `/** Limite do inline de áudio do gateway (base64 infla ~33% sobre os bytes). */` | `supabase/functions/_shared/conversation-intel-core.ts` |
| `// Jitter ±30% para evitar thundering herd quando múltiplas edges falham simultaneamente` | `supabase/functions/_shared/cookies.ts` |
| `const jitter = base * 0.3 * (Math.random() * 2 - 1);` | `supabase/functions/_shared/cookies.ts` |
| `return (espaco > limite * 0.6 ? corte.slice(0, espaco) : corte).trim();` | `supabase/functions/_shared/email-writer.ts` |
| `* - Base 15s, cap 600s, max 4 tentativas, jitter ±20%.` | `supabase/functions/_shared/hiker-client.ts` |
| `const jitter = 1 + (rand() * 0.2 - 0.1);` | `supabase/functions/_shared/hiker-client.ts` |
| `const jitter = 1 + (rand() * 0.4 - 0.2); // ±20%` | `supabase/functions/_shared/hiker-client.ts` |
| `// As funções são 100% puras (recebem a base pública e o secret como` | `supabase/functions/_shared/tracking-links.ts` |
| `// esm.sh em runtime Deno). Cobre 90% dos casos de scraping: title, headings,` | `supabase/functions/_shared/web-scrape/html-to-markdown.ts` |
| `// eslint-disable-next-line no-control-regex -- intencional: detecta se o assunto é 100% ASCII (0-127)` | `supabase/functions/campaign-dispatch/index.ts` |
| `// (`taxId must be a string that obeys cnpj`): 21 itens falharam 100% assim.` | `supabase/functions/cnpj-enrich-worker/index.ts` |
| `// 30s, 60s, 2m, 4m, 8m (cap 15m) + jitter até 20%` | `supabase/functions/cnpj-enrich-worker/index.ts` |
| `return Math.floor(base * (1 + Math.random() * 0.2));` | `supabase/functions/cnpj-enrich-worker/index.ts` |
| `// clicou — recebia 401 em 100% dos cliques. Agora o agendador continua` | `supabase/functions/email-poll-replies/index.ts` |
| `// Chaos Engineering: injeta falha sintética em 1% das tasks quando habilitado` | `supabase/functions/scrape-queue-worker/index.ts` |
| `// 100% dos cliques. Agora o agendador continua entrando pelo mesmo caminho e` | `supabase/functions/vault-cookie-health/index.ts` |
| `// Chaos: 1% de falha sintética (determinística por task_id, auditada).` | `supabase/functions/web-scrape-worker/index.ts` |

## H. Parâmetros de negócio (constantes, prazos, limites)

### H.1 Constantes

| Constante | Valor | Arquivo |
|---|---|---|
| `CHAVE_CONFIG` | `"lux_config"` | `extension/background.js` |
| `STATIC_CACHE` | `"lux-ia-static-v2"` | `public/sw.js` |
| `OFFLINE_PAGE` | `"/offline.html"` | `public/sw.js` |
| `MAX_MAP_COMPANIES` | `2000` | `src/components/lux/CompaniesMapView.tsx` |
| `ITENS_POR_PAGINA` | `20` | `src/components/lux/CompaniesView.tsx` |
| `LOTE_EXPORTACAO` | `1` | `src/components/lux/CompaniesView.tsx` |
| `MAX_LOTES_EXPORTACAO` | `50` | `src/components/lux/CompaniesView.tsx` |
| `PAGINA_DE_SINAIS` | `50` | `src/components/lux/IntentSignalsView.tsx` |
| `EXAMPLE_DOMAIN` | `"natura.com.br"` | `src/components/lux/LushaIntelligenceView.tsx` |
| `EXAMPLE_LINKEDIN` | `"linkedin.com/company/natura"` | `src/components/lux/LushaIntelligenceView.tsx` |
| `COLUNAS_RESUMO` | `"department, seniority, email, linkedin_url, confidence_score"` | `src/components/lux/StakeholderFinderView.tsx` |
| `ITENS_POR_PAGINA` | `24` | `src/components/lux/StakeholderFinderView.tsx` |
| `TETO_AMOSTRA_RESUMO` | `5` | `src/components/lux/StakeholderFinderView.tsx` |
| `QUALIFIED_SCORE_THRESHOLD` | `60` | `src/components/lux/company-filters-utils.ts` |
| `MAX_DESTINATARIOS` | `20` | `src/components/lux/analytics/ScheduledReportsTab.tsx` |
| `LOTE_DE_IDS` | `200` | `src/components/lux/analytics/useAtribuicao.ts` |
| `MESES` | `6` | `src/components/lux/analytics/useCohort.ts` |
| `COUNT` | `35` | `src/components/lux/auth/FloatingParticles.tsx` |
| `MOUSE_RADIUS` | `120` | `src/components/lux/auth/FloatingParticles.tsx` |
| `PAGE_SIZE` | `1000` | `src/components/lux/companies/ImportCompaniesDialog.tsx` |
| `PAGE_SIZE` | `20` | `src/components/lux/integrations/EmailSyncHistorySheet.tsx` |
| `MAX_BADGE` | `9` | `src/components/lux/layout/Sidebar.tsx` |
| `PAGE_SIZE` | `10` | `src/components/lux/lusha/SessionsPanel.tsx` |
| `DUPLICATE_WINDOW_MS` | `24` | `src/components/lux/lusha/historyUtils.ts` |
| `REFETCH_MS` | `15` | `src/components/lux/monitoring/AutomationStatusPanel.tsx` |
| `WINDOW_HOURS` | `24` | `src/components/lux/monitoring/AutomationStatusPanel.tsx` |
| `LIMITE_DE_LINHAS` | `1000` | `src/components/lux/monitoring/CircuitBreakerHistoryCard.tsx` |
| `DEFAULT_PAGE_SIZE` | `5` | `src/components/lux/monitoring/DlqAlertSettingsCard.tsx` |
| `LOTE_EXPORTACAO` | `1` | `src/components/lux/monitoring/ExecucoesTab.tsx` |
| `MAX_LOTES_EXPORTACAO` | `50` | `src/components/lux/monitoring/ExecucoesTab.tsx` |
| `LOTES_VAZIOS_DE_ALERTA` | `5` | `src/components/lux/monitoring/RotinasHttpPanel.tsx` |
| `VISIBLE_LIMIT` | `50` | `src/components/lux/monitoring/ScrapeQueuePanel.tsx` |
| `ALERT_THRESHOLD` | `3` | `src/components/lux/monitoring/SlaAutoTuneBlockedCard.tsx` |
| `PAGE_SIZE` | `30` | `src/components/lux/monitoring/SlaHistoryCard.tsx` |
| `MAX_ROWS` | `300` | `src/components/lux/monitoring/SlaHistoryCard.tsx` |
| `ALL_QUEUES` | `"__all__"` | `src/components/lux/monitoring/SourceComparisonReport.tsx` |
| `MINUTE` | `60` | `src/components/lux/monitoring/cronFreshness.ts` |
| `HOUR` | `60` | `src/components/lux/monitoring/cronFreshness.ts` |
| `DAY` | `24` | `src/components/lux/monitoring/cronFreshness.ts` |
| `FLAG_EXTRACAO_IA` | `"web_scrape_extract_enabled"` | `src/components/lux/monitoring/webScrapeExtract.ts` |
| `CHAVE_DISPENSA` | `"lux-checklist-primeiros-passos-dispensado"` | `src/components/lux/onboarding/ChecklistPrimeirosPassos.tsx` |
| `CHAVE_RECOLHIDO` | `"lux-checklist-primeiros-passos-recolhido"` | `src/components/lux/onboarding/ChecklistPrimeirosPassos.tsx` |
| `TELA_ESTREITA` | `"(max-width: 1023px)"` | `src/components/lux/onboarding/ChecklistPrimeirosPassos.tsx` |
| `PAGE_SIZE` | `50` | `src/components/lux/organizations/MembershipAuditLog.tsx` |
| `MAX_BYTES` | `2` | `src/components/lux/settings/AvatarUploader.tsx` |
| `MOBILE_BREAKPOINT` | `768` | `src/hooks/use-mobile.tsx` |
| `TOAST_LIMIT` | `1` | `src/hooks/use-toast.ts` |
| `TOAST_REMOVE_DELAY` | `1000000` | `src/hooks/use-toast.ts` |
| `DELETION_CONFIRMATION_PHRASE` | `"EXCLUIR MINHA CONTA"` | `src/hooks/useAccountDeletion.ts` |
| `PAGE` | `1000` | `src/hooks/useAuditLogExport.ts` |
| `MAX_PAGES` | `200` | `src/hooks/useAuditLogExport.ts` |
| `CAMPAIGN_MESSAGES_LIMIT` | `500` | `src/hooks/useCampaignMessages.ts` |
| `CHAVE_CNPJ_AUTO_ENRICH` | `"org-cnpj-auto-enrich"` | `src/hooks/useCnpjAutoEnrichSetting.ts` |
| `POLL_INTERVAL_MS` | `2500` | `src/hooks/useCnpjEnrich.ts` |
| `POLL_TIMEOUT_MS` | `90` | `src/hooks/useCnpjEnrich.ts` |
| `LIMIT` | `20` | `src/hooks/useCnpjEnrichFailures.ts` |
| `CHAVE_SERIES_DO_PAINEL` | `"dashboard-sparklines"` | `src/hooks/useDashboardSparklines.ts` |
| `DIAS_DA_SERIE` | `7` | `src/hooks/useDashboardSparklines.ts` |
| `HISTORY_LIMIT` | `288` | `src/hooks/useDbHealth.ts` |
| `MAX_ENTRIES` | `200` | `src/hooks/useDryRunLogs.ts` |
| `ESPELHO_NAO_CRIADO` | `"42P01"` | `src/hooks/useEspelhoEntidades.ts` |
| `ESPELHO_NAO_CRIADO_POSTGREST` | `"PGRST205"` | `src/hooks/useEspelhoEntidades.ts` |
| `TWENTY_FOUR_HOURS_MS` | `24` | `src/hooks/useInstagramResults.ts` |
| `INSTAGRAM_RESULTS_LIMIT` | `500` | `src/hooks/useInstagramResults.ts` |
| `RECHECK_MS` | `60` | `src/hooks/useIpBlockedNotice.ts` |
| `CHAVE_ANTIGA` | `"lusha-dm:notif-prefs:v1"` | `src/hooks/useLushaNotifPrefs.ts` |
| `CHAVE_NOVIDADES_ADMIN` | `"admin-novidades"` | `src/hooks/useNovidadesAdmin.ts` |
| `LIMITE_DE_NOVIDADES` | `50` | `src/hooks/useNovidadesAdmin.ts` |
| `CHAVE_PAPEIS_GLOBAIS` | `"admin-papeis-globais"` | `src/hooks/usePapeisGlobais.ts` |
| `GOOGLE_MONTHLY_CREDIT_USD` | `200` | `src/hooks/usePlacesApiUsage.ts` |
| `CHAVE_MFA_DA_PLATAFORMA` | `"politica-mfa-plataforma"` | `src/hooks/usePoliticaMfaDaPlataforma.ts` |
| `MAX_RECENT` | `5` | `src/hooks/useRecentViews.ts` |
| `MAX_ATTEMPTS` | `3` | `src/hooks/useRevelarDecisor.ts` |
| `CHAVE_ROTINAS_HTTP` | `"cron-http-resumo"` | `src/hooks/useRotinasHttp.ts` |
| `CHAVE_TRABALHADORES` | `"scrape-worker-state"` | `src/hooks/useRotinasHttp.ts` |
| `TAMANHO_PAGINA_LOGINS` | `200` | `src/hooks/useTentativasLogin.ts` |
| `LIMITE_DE_EVENTOS` | `200` | `src/hooks/useWorkflowRunEvents.ts` |
| `EVENTO` | `"lux:acao-de-atalho"` | `src/lib/acaoDeAtalho.ts` |
| `LIMITE_REQUISICOES_POR_HORA` | `600` | `src/lib/apiRateLimit.ts` |
| `PERCENTUAL_DE_ATENCAO` | `80` | `src/lib/apiRateLimit.ts` |
| `MAX_AUDIO_BYTES_UI` | `15` | `src/lib/audio-ligacao.ts` |
| `BLOCO` | `0` | `src/lib/audio-ligacao.ts` |
| `RELATORIO_PADRAO` | `"summary"` | `src/lib/bi-embed.ts` |
| `ORIGEM_PADRAO` | `"https://promo-lux-v2.vercel.app"` | `src/lib/bi-embed.ts` |
| `LARGURA_PADRAO` | `"full"` | `src/lib/dashboard-layout.ts` |
| `LARGURA_MM` | `180` | `src/lib/exportAnalyticsPDF.ts` |
| `MARGEM_MM` | `15` | `src/lib/exportAnalyticsPDF.ts` |
| `TOPO_MM` | `28` | `src/lib/exportAnalyticsPDF.ts` |
| `RAIO_DA_TERRA_KM` | `6371` | `src/lib/geo.ts` |
| `FUNDO` | `"#0A0D14"` | `src/lib/graficosParaPDF.ts` |
| `ESCALA` | `2` | `src/lib/graficosParaPDF.ts` |
| `CRLF` | `"\r\n"` | `src/lib/ical.ts` |
| `DURACAO_PADRAO_MINUTOS` | `30` | `src/lib/ical.ts` |
| `VAZIO` | `"-"` | `src/lib/jobReportCsv.ts` |
| `FALLBACK_CURRENCY` | `"BRL"` | `src/lib/money.ts` |
| `THROTTLE_MS` | `1500` | `src/lib/orgErrorHandler.ts` |
| `CORRELATION_WINDOW_MS` | `5` | `src/lib/orgErrorHandler.ts` |
| `AUDIT_THROTTLE_MS` | `1000` | `src/lib/orgErrorHandler.ts` |
| `SEM_ETAPA` | `"sem-etapa"` | `src/lib/pipeline-funnel.ts` |
| `COR_PADRAO` | `"hsl(var(--muted-foreground))"` | `src/lib/pipeline-funnel.ts` |
| `MAX_ENVIOS_POR_SESSAO` | `5` | `src/lib/reportarErro.ts` |
| `INTERVALO_MINIMO_MS` | `1000` | `src/lib/reportarErro.ts` |
| `TRACEPARENT_HEADER` | `"traceparent"` | `src/lib/tracingBrowser.ts` |
| `SEGMENTO_FUNCTIONS` | `"/functions/v1/"` | `src/lib/tracingBrowser.ts` |
| `FONTE_COM_CANCELAMENTO_REMOTO` | `"gmaps"` | `src/lib/api/execucoes.ts` |
| `IMPROVE_SUCCESS_DELTA` | `0.02` | `src/lib/resilience/compareReport.ts` |
| `IMPROVE_P95_PCT` | `0.05` | `src/lib/resilience/compareReport.ts` |
| `JANELA_PADRAO_MINUTOS` | `360` | `src/lib/workflows/agenda.ts` |
| `TODOS_OS_VALORES` | `"todos"` | `src/lib/workflows/eventos.ts` |
| `LOTE_EXPORTACAO` | `1` | `src/pages/Monitoring.tsx` |
| `MAX_LOTES_EXPORTACAO` | `50` | `src/pages/Monitoring.tsx` |
| `ATUALIZADA_EM` | `"27 de dezembro de 2026"` | `src/pages/PrivacyPolicy.tsx` |
| `FAIL_OPEN_TOLERANCE_MS` | `60` | `supabase/functions/_shared/api-rate-limit.ts` |
| `APOLLO_CACHE_TTL_HIT_SECONDS` | `7` | `supabase/functions/_shared/apollo-cache.ts` |
| `APOLLO_CACHE_TTL_EMPTY_SECONDS` | `24` | `supabase/functions/_shared/apollo-cache.ts` |
| `APOLLO_COOLDOWN_FORBIDDEN_SECONDS` | `6` | `supabase/functions/_shared/apollo-cache.ts` |
| `APOLLO_COOLDOWN_RATE_LIMIT_SECONDS` | `15` | `supabase/functions/_shared/apollo-cache.ts` |
| `DEFAULT_TIMEOUT_MS` | `15` | `supabase/functions/_shared/apollo-client.ts` |
| `CLOSED_CACHE_TTL_MS` | `3000` | `supabase/functions/_shared/circuit-breaker.ts` |
| `BASE_AUTENTICADA` | `"https://api.cnpja.com/office"` | `supabase/functions/_shared/cnpja-client.ts` |
| `BASE_ABERTA` | `"https://open.cnpja.com/office"` | `supabase/functions/_shared/cnpja-client.ts` |
| `PRAZO_PADRAO_MS` | `15` | `supabase/functions/_shared/cnpja-client.ts` |
| `CABECALHO_VERSAO` | `"x-contract-version"` | `supabase/functions/_shared/contrato-versao.ts` |
| `PARAM_VERSAO` | `"contract_version"` | `supabase/functions/_shared/contrato-versao.ts` |
| `CABECALHO_DEPRECIACAO` | `"deprecation"` | `supabase/functions/_shared/contrato-versao.ts` |
| `CABECALHO_SUNSET` | `"sunset"` | `supabase/functions/_shared/contrato-versao.ts` |
| `CODIGO_VALIDACAO` | `"validacao_falhou"` | `supabase/functions/_shared/contrato.ts` |
| `CODIGO_JSON_INVALIDO` | `"json_invalido"` | `supabase/functions/_shared/contrato.ts` |
| `STATUS_VALIDACAO` | `422` | `supabase/functions/_shared/contrato.ts` |
| `MENSAGEM_VALIDACAO` | `"Dados inválidos."` | `supabase/functions/_shared/contrato.ts` |
| `MAX_CAMPOS` | `50` | `supabase/functions/_shared/contrato.ts` |
| `MAX_AUDIO_BYTES` | `15` | `supabase/functions/_shared/conversation-intel-core.ts` |
| `MAX_TRANSCRICAO_SEGMENTOS` | `400` | `supabase/functions/_shared/conversation-intel-core.ts` |
| `MASCARA` | `"***"` | `supabase/functions/_shared/dado-pessoal.ts` |
| `UNSUBSCRIBE_MAX_AGE_SECONDS` | `180` | `supabase/functions/_shared/descadastro.ts` |
| `UNSUBSCRIBE_TARGET` | `"unsubscribe"` | `supabase/functions/_shared/descadastro.ts` |
| `LIMITE_POR_LOTE` | `25` | `supabase/functions/_shared/email-writer.ts` |
| `LIMITE_ASSUNTO` | `70` | `supabase/functions/_shared/email-writer.ts` |
| `LIMITE_CORPO` | `900` | `supabase/functions/_shared/email-writer.ts` |
| `CABECALHO_CORRELACAO` | `"x-correlation-id"` | `supabase/functions/_shared/erro-resposta.ts` |
| `CABECALHO_TESTE` | `"x-test"` | `supabase/functions/_shared/erro-resposta.ts` |
| `PRAZO_PADRAO_MS` | `20` | `supabase/functions/_shared/fetch-timeout.ts` |
| `GEOCODE_CACHE_MAX` | `500` | `supabase/functions/_shared/geocodificador.ts` |
| `ESPERA_TOTAL_MAX_MS` | `20` | `supabase/functions/_shared/hiker-client.ts` |
| `BASE` | `"https://api.leadcontact.ai/api/contact"` | `supabase/functions/_shared/leadcontact-client.ts` |
| `EXT_ORIGIN` | `"chrome-extension://imhlnhlbiencamnbpigopiibddajimep"` | `supabase/functions/_shared/leadcontact-client.ts` |
| `TETO_HTML_BYTES` | `2` | `supabase/functions/_shared/leitura-com-teto.ts` |
| `TETO_RESPOSTA_BYTES` | `64` | `supabase/functions/_shared/leitura-com-teto.ts` |
| `LLM_MODELO_PADRAO` | `"google/gemini-2.5-flash"` | `supabase/functions/_shared/llm-config.ts` |
| `LUSHA_REVEAL_OPERATION` | `"reveal"` | `supabase/functions/_shared/lusha-credit-log.ts` |
| `LUSHA_REVEAL_API_VERSION` | `"v2"` | `supabase/functions/_shared/lusha-credit-log.ts` |
| `LIMITE_CONSULTAS_PLACES_POR_HORA` | `240` | `supabase/functions/_shared/places-orcamento.ts` |
| `FUNCAO_CONTADOR_PLACES` | `"gmaps-places-search"` | `supabase/functions/_shared/places-orcamento.ts` |
| `LIMITE` | `200` | `supabase/functions/_shared/qa-run-key.ts` |
| `MAX_MESSAGE` | `1000` | `supabase/functions/_shared/registrar-erro-da-edge.ts` |
| `LIMITE_DO_MOTIVO` | `500` | `supabase/functions/_shared/registro-de-pulo-do-relatorio.ts` |
| `SCIM_USER_SCHEMA` | `"urn:ietf:params:scim:schemas:core:2.0:User"` | `supabase/functions/_shared/scim-core.ts` |
| `SCIM_LIST_SCHEMA` | `"urn:ietf:params:scim:api:messages:2.0:ListResponse"` | `supabase/functions/_shared/scim-core.ts` |
| `SCIM_GROUP_SCHEMA` | `"urn:ietf:params:scim:schemas:core:2.0:Group"` | `supabase/functions/_shared/scim-core.ts` |
| `PAPEL_MINIMO_SCIM` | `"viewer"` | `supabase/functions/_shared/scim-core.ts` |
| `FUSO_PADRAO` | `"America/Sao_Paulo"` | `supabase/functions/_shared/send-window.ts` |
| `UA_SITE` | `"Mozilla/5.0 (compatible; lux-site-email/1.0)"` | `supabase/functions/_shared/site-email.ts` |
| `REMETENTE_SONDAGEM` | `"verify@example.com"` | `supabase/functions/_shared/smtp-check.ts` |
| `MAX_TRACKED_LINKS` | `50` | `supabase/functions/_shared/tracking-links.ts` |
| `TRACKING_MAX_AGE_SECONDS` | `90` | `supabase/functions/_shared/tracking-signature.ts` |
| `TRACKING_CLOCK_SKEW_SECONDS` | `24` | `supabase/functions/_shared/tracking-signature.ts` |
| `MAX_DESTINATARIOS_POR_PASSO` | `200` | `supabase/functions/_shared/workflow-steps.ts` |
| `MAX_PASSOS` | `50` | `supabase/functions/_shared/workflow-steps.ts` |
| `PONTOS_PERFIL` | `50` | `supabase/functions/_shared/domain/ipc/scoring.ts` |
| `UA_SCRAPER` | `"lux-web-scraper"` | `supabase/functions/_shared/web-scrape/discover.ts` |
| `LIMITE_POR_HORA` | `120` | `supabase/functions/ai-agent/index.ts` |
| `LOTE` | `500` | `supabase/functions/audit-stream-runner/index.ts` |
| `PRAZO_ENVIO_MS` | `20` | `supabase/functions/audit-stream-runner/index.ts` |
| `MAX_STREAMS_POR_CICLO` | `50` | `supabase/functions/audit-stream-runner/index.ts` |
| `MAX_ATTEMPTS` | `5` | `supabase/functions/auth-rate-limit/index.ts` |
| `WINDOW_MINUTES` | `15` | `supabase/functions/auth-rate-limit/index.ts` |
| `MAX_DISTINCT_PER_IP` | `10` | `supabase/functions/auth-rate-limit/index.ts` |
| `MAX_IDENTIFIER_LEN` | `254` | `supabase/functions/auth-rate-limit/schema.ts` |
| `DURACAO_PADRAO_MS` | `30` | `supabase/functions/calendar-sync/calendario.ts` |
| `GOOGLE` | `"https://www.googleapis.com/calendar/v3"` | `supabase/functions/calendar-sync/index.ts` |
| `GRAPH` | `"https://graph.microsoft.com/v1.0"` | `supabase/functions/calendar-sync/index.ts` |
| `LIMITE_PADRAO` | `50` | `supabase/functions/calendar-sync/schema.ts` |
| `LIMITE_MIN` | `1` | `supabase/functions/calendar-sync/schema.ts` |
| `LIMITE_MAX` | `200` | `supabase/functions/calendar-sync/schema.ts` |
| `MAX_TENTATIVAS_POR_ETAPA` | `3` | `supabase/functions/campaign-dispatch/envio.ts` |
| `ESPERA_NOVA_TENTATIVA_MS` | `60` | `supabase/functions/campaign-dispatch/envio.ts` |
| `BATCH_PER_CAMPAIGN` | `25` | `supabase/functions/campaign-dispatch/index.ts` |
| `PAGINA` | `1000` | `supabase/functions/campaign-enqueue-recipients/index.ts` |
| `TTL_SUCCESS_MS` | `30` | `supabase/functions/cnpj-enrich/index.ts` |
| `TTL_NOT_FOUND_MS` | `24` | `supabase/functions/cnpj-enrich/index.ts` |
| `MIN_CNPJ` | `11` | `supabase/functions/cnpj-enrich/schema.ts` |
| `MAX_CNPJ` | `20` | `supabase/functions/cnpj-enrich/schema.ts` |
| `TTL_SUCCESS_MS` | `30` | `supabase/functions/cnpj-enrich-worker/index.ts` |
| `TTL_NOT_FOUND_MS` | `24` | `supabase/functions/cnpj-enrich-worker/index.ts` |
| `MIN_TEXT` | `10` | `supabase/functions/conversation-intel/schema.ts` |
| `PRAZO_SMTP_MS` | `5` | `supabase/functions/email-verify/index.ts` |
| `LIMITE_POR_HORA` | `40` | `supabase/functions/email-writer-bulk/index.ts` |
| `CONCORRENCIA` | `3` | `supabase/functions/email-writer-bulk/index.ts` |
| `MAX_BODY` | `8` | `supabase/functions/error-report/index.ts` |
| `WINDOW_MINUTES` | `15` | `supabase/functions/error-report/index.ts` |
| `MAX_PER_IP` | `30` | `supabase/functions/error-report/index.ts` |
| `MAX_MESSAGE` | `1000` | `supabase/functions/error-report/schema.ts` |
| `MAX_STACK` | `4000` | `supabase/functions/error-report/schema.ts` |
| `MAX_UA` | `300` | `supabase/functions/error-report/schema.ts` |
| `MAX_ROWS` | `20000` | `supabase/functions/export-scrape-job/index.ts` |
| `PAGE` | `1000` | `supabase/functions/export-scrape-job/index.ts` |
| `BUCKET` | `"job-exports"` | `supabase/functions/export-scrape-job/index.ts` |
| `SCOPE_EXTENSAO` | `"extension"` | `supabase/functions/extension-ingest/index.ts` |
| `SCOPE_GENERICO` | `"write"` | `supabase/functions/extension-ingest/index.ts` |
| `TABELA_EMPRESA` | `"companies"` | `supabase/functions/extension-ingest/index.ts` |
| `TABELA_PESSOA` | `"stakeholders"` | `supabase/functions/extension-ingest/index.ts` |
| `CB_THRESHOLD` | `5` | `supabase/functions/gmaps-proxy/index.ts` |
| `CB_RESET_TIMEOUT` | `60000` | `supabase/functions/gmaps-proxy/index.ts` |
| `GMAPS_API_BASE` | `"https://gmaps.atomicabr.com.br/api/v1"` | `supabase/functions/gmaps-proxy/index.ts` |
| `LIMITE_GEOCODE_POR_HORA` | `600` | `supabase/functions/gmaps-proxy/index.ts` |
| `LIMITE_PLACES_DIRETO_POR_HORA` | `240` | `supabase/functions/gmaps-proxy/index.ts` |
| `HUBSPOT_API` | `"https://api.hubapi.com"` | `supabase/functions/hubspot-sync/index.ts` |
| `PAGINA` | `100` | `supabase/functions/hubspot-sync/index.ts` |
| `TETO_EMPRESAS` | `1000` | `supabase/functions/hubspot-sync/index.ts` |
| `PAGINA_NEGOCIOS` | `200` | `supabase/functions/hubspot-sync/index.ts` |
| `TETO_NEGOCIOS` | `2000` | `supabase/functions/hubspot-sync/index.ts` |
| `PAGINA_STAKEHOLDERS` | `200` | `supabase/functions/hubspot-sync/index.ts` |
| `LUSHA_DM_OPERATION` | `"decision_makers"` | `supabase/functions/lusha-decision-makers/index.ts` |
| `LUSHA_DM_API_VERSION` | `"v3"` | `supabase/functions/lusha-decision-makers/index.ts` |
| `REVEAL_RATE_LIMIT_PER_HOUR` | `50` | `supabase/functions/lusha-reveal/index.ts` |
| `MAX_CONTATOS` | `100` | `supabase/functions/lusha-reveal/schema.ts` |
| `ESCOPO` | `"mcp-query"` | `supabase/functions/mcp-query/index.ts` |
| `ENVIO_RATE_LIMIT_PER_HOUR` | `30` | `supabase/functions/message-send/index.ts` |
| `CRON_LOTE` | `20` | `supabase/functions/message-send/index.ts` |
| `LIMITE_TEXTO_SMS` | `1600` | `supabase/functions/message-send/index.ts` |
| `LIMITE_TEXTO_WHATSAPP` | `4096` | `supabase/functions/message-send/schema.ts` |
| `LOTE_PADRAO` | `3` | `supabase/functions/news-signals-collect/index.ts` |
| `LOTE_MAX` | `10` | `supabase/functions/news-signals-collect/index.ts` |
| `TIMEOUT_FETCH_MS` | `9` | `supabase/functions/news-signals-collect/index.ts` |
| `JANELA_DIAS` | `30` | `supabase/functions/news-signals-collect/index.ts` |
| `TETO_SINAIS_POR_EMPRESA` | `25` | `supabase/functions/news-signals-collect/index.ts` |
| `LIMITE` | `50` | `supabase/functions/oracle-pull-crm/schema.ts` |
| `LIMITE_LOTE` | `50` | `supabase/functions/oracle-push-crm/schema.ts` |
| `ALERT_EVENT` | `"security.org_violation_threshold"` | `supabase/functions/org-violation-alerts/index.ts` |
| `ERROR_RATE_THRESHOLD` | `5.0` | `supabase/functions/pg-net-watchdog/index.ts` |
| `BACKLOG_THRESHOLD` | `100` | `supabase/functions/pg-net-watchdog/index.ts` |
| `API` | `"https://api.pipedrive.com/v1"` | `supabase/functions/pipedrive-sync/pipedrive.ts` |
| `BUCKET` | `"avatars"` | `supabase/functions/profile-avatar/index.ts` |
| `MAX_BYTES` | `2` | `supabase/functions/profile-avatar/index.ts` |
| `BUCKET_ATIVO` | `"job-exports"` | `supabase/functions/prune-job-exports/arquivamento.ts` |
| `BUCKET_ARQUIVO` | `"job-exports-arquivo"` | `supabase/functions/prune-job-exports/arquivamento.ts` |
| `LOTE` | `500` | `supabase/functions/prune-job-exports/index.ts` |
| `FATIA` | `100` | `supabase/functions/prune-job-exports/index.ts` |
| `PAGINA_LIST` | `1000` | `supabase/functions/prune-job-exports/index.ts` |
| `PAGINA_DB` | `1000` | `supabase/functions/prune-job-exports/index.ts` |
| `MAX_PROFUNDIDADE` | `5` | `supabase/functions/prune-job-exports/index.ts` |
| `MAX_ENTRADAS` | `50` | `supabase/functions/prune-job-exports/index.ts` |
| `RETENCAO_DIAS_PADRAO` | `90` | `supabase/functions/prune-job-exports/schema.ts` |
| `RETENCAO_DIAS_MIN` | `7` | `supabase/functions/prune-job-exports/schema.ts` |
| `RETENCAO_DIAS_MAX` | `3650` | `supabase/functions/prune-job-exports/schema.ts` |
| `PASSO` | `1000` | `supabase/functions/public-api/reports.ts` |
| `LIMITE_LINHAS` | `200` | `supabase/functions/public-api/reports.ts` |
| `ESCOPO` | `"purge-soft-deleted"` | `supabase/functions/purge-soft-deleted/index.ts` |
| `SCIM_ERROR_SCHEMA` | `"urn:ietf:params:scim:api:messages:2.0:Error"` | `supabase/functions/scim/index.ts` |
| `SCIM_CONTENT_TYPE` | `"application/scim+json"` | `supabase/functions/scim/index.ts` |
| `CIRCUIT_SERVICE` | `"gmaps"` | `supabase/functions/scrape-queue-worker/index.ts` |
| `DEFER_DELAY_SECS` | `60` | `supabase/functions/scrape-queue-worker/index.ts` |
| `GMAPS_API_BASE` | `"https://gmaps.atomicabr.com.br/api/v1"` | `supabase/functions/scrape-queue-worker/index.ts` |
| `BATCH_SIZE` | `10` | `supabase/functions/scrape-queue-worker/index.ts` |
| `PARALLEL_CHUNK` | `3` | `supabase/functions/scrape-queue-worker/index.ts` |
| `MAX_RECIPIENTS` | `20` | `supabase/functions/send-scheduled-reports/index.ts` |
| `PAGE_SIZE` | `500` | `supabase/functions/sync-espelho/index.ts` |
| `MAX_PAGES` | `400` | `supabase/functions/sync-espelho/index.ts` |
| `MAX_TENTATIVAS` | `3` | `supabase/functions/sync-espelho/index.ts` |
| `CLICK_THROTTLE_MS` | `60` | `supabase/functions/track-click/index.ts` |
| `MAX_DLQ_IDS` | `500` | `supabase/functions/web-dlq-replay/schema.ts` |
| `MAX_LIMIT` | `500` | `supabase/functions/web-dlq-replay/schema.ts` |
| `MAX_REASON` | `200` | `supabase/functions/web-dlq-replay/schema.ts` |
| `LIMITE_POR_HORA` | `60` | `supabase/functions/web-scrape-discover/index.ts` |
| `MAX_PAGINAS` | `8` | `supabase/functions/web-scrape-discover/schema.ts` |
| `PADRAO_MAX_PAGINAS` | `4` | `supabase/functions/web-scrape-discover/schema.ts` |
| `LIMITE_POR_HORA` | `300` | `supabase/functions/web-scrape-enqueue/index.ts` |
| `MAX_WAIT_FOR_MS` | `15000` | `supabase/functions/web-scrape-enqueue/schema.ts` |
| `MIN_MAX_BYTES` | `1024` | `supabase/functions/web-scrape-enqueue/schema.ts` |
| `MAX_MAX_BYTES` | `10` | `supabase/functions/web-scrape-enqueue/schema.ts` |
| `PADRAO_MAX_BYTES` | `2` | `supabase/functions/web-scrape-enqueue/schema.ts` |
| `MAX_PRIORITY` | `10` | `supabase/functions/web-scrape-enqueue/schema.ts` |
| `MIN_SLA_SECONDS` | `10` | `supabase/functions/web-scrape-enqueue/schema.ts` |
| `MAX_SLA_SECONDS` | `3600` | `supabase/functions/web-scrape-enqueue/schema.ts` |
| `LIMITE_POR_HORA` | `120` | `supabase/functions/web-scrape-extract/index.ts` |
| `MAX_INSTRUCTION` | `1000` | `supabase/functions/web-scrape-extract/schema.ts` |
| `INSTRUCTION_PADRAO` | `"Extraia os campos do schema a partir do markdown."` | `supabase/functions/web-scrape-extract/schema.ts` |
| `BATCH_SIZE` | `8` | `supabase/functions/web-scrape-worker/index.ts` |
| `PARALLEL_CHUNK` | `3` | `supabase/functions/web-scrape-worker/index.ts` |
| `DEFAULT_TIMEOUT_MS` | `20` | `supabase/functions/web-scrape-worker/index.ts` |
| `MAX_REDIRECTS` | `5` | `supabase/functions/web-scrape-worker/index.ts` |
| `ROBOTS_TTL_HOURS` | `24` | `supabase/functions/web-scrape-worker/index.ts` |
| `USER_AGENT` | `"lux-web-scraper/1.0 (+https://promo-lux-v2.vercel.app)"` | `supabase/functions/web-scrape-worker/index.ts` |
| `MAX_ATTEMPTS` | `5` | `supabase/functions/webhook-dispatcher/index.ts` |
| `BATCH` | `25` | `supabase/functions/webhook-dispatcher/index.ts` |
| `MAXIMO_CAMPOS` | `8` | `supabase/functions/webhook-dispatcher/payload-do-destino.ts` |
| `JANELA_PADRAO_MINUTOS` | `360` | `supabase/functions/workflow-engine/agenda.ts` |
| `TAMANHO_DA_PAGINA` | `200` | `supabase/functions/workflow-engine/agenda.ts` |
| `MAX_PAGINAS` | `20` | `supabase/functions/workflow-engine/agenda.ts` |
| `MAX_GATILHOS` | `10` | `supabase/functions/workflow-engine/eventos.ts` |
| … +8 linhas — lista completa em `context.json` | | |

### H.2 Prazos, expirações e janelas de tempo

| Trecho | Arquivo |
|---|---|
| `timeout: 120_000,` | `playwright.config.ts` |
| `setTimeout(() => setShowReconnected(false), 3000);` | `src/components/lux/ConnectionStatus.tsx` |
| `phaseTimers.push(window.setTimeout(() => { setSearchStatusMsg("Buscando decisores (Decision Makers V3)..."); setSearchProgress(55); }, 2200));` | `src/components/lux/LushaIntelligenceView.tsx` |
| `phaseTimers.push(window.setTimeout(() => { setSearchStatusMsg("Persistindo contatos no banco..."); setSearchProgress(85); }, 7500));` | `src/components/lux/LushaIntelligenceView.tsx` |
| `phaseTimers.push(window.setTimeout(() => { setSearchStatusMsg("Recebendo resposta e normalizando dados..."); setSearchProgress(72); }, 4500));` | `src/components/lux/LushaIntelligenceView.tsx` |
| `const timer = setTimeout(() => setActive(true), 1200);` | `src/components/lux/OnboardingTour.tsx` |
| `{ value: "24h", label: "Últimas 24h", ms: 24 * 60 * 60 * 1000 },` | `src/components/lux/OrgViolationsView.tsx` |
| `{ value: "30d", label: "Últimos 30 dias", ms: 30 * 24 * 60 * 60 * 1000 },` | `src/components/lux/OrgViolationsView.tsx` |
| `{ value: "7d", label: "Últimos 7 dias", ms: 7 * 24 * 60 * 60 * 1000 },` | `src/components/lux/OrgViolationsView.tsx` |
| `{ value: "90d", label: "Últimos 90 dias", ms: 90 * 24 * 60 * 60 * 1000 },` | `src/components/lux/OrgViolationsView.tsx` |
| `window.setTimeout(() => setHighlightedMemberId((id) => (id === member.id ? null : id)), 2400);` | `src/components/lux/OrganizationsView.tsx` |
| `const expires = new Date(deletedAt).getTime() + 30 * 24 * 60 * 60 * 1000;` | `src/components/lux/RecycleBinView.tsx` |
| `return Math.max(0, Math.ceil((expires - Date.now()) / (24 * 60 * 60 * 1000)));` | `src/components/lux/RecycleBinView.tsx` |
| `setTimeout(() => window.location.reload(), 1000);` | `src/components/lux/SettingsView.tsx` |
| `setTimeout(() => setCopiedEmail(null), 2000);` | `src/components/lux/StakeholderFinderView.tsx` |
| `setTimeout(() => setCopied(false), 1500);` | `src/components/lux/company-detail/CopyButton.tsx` |
| `until: new Date(Date.now() + dias * 24 * 60 * 60 * 1000).toISOString(),` | `src/components/lux/deals/DealTasksPanel.tsx` |
| `setTimeout(() => setCopied(false), 1500);` | `src/components/lux/integrations/ApiKeysPanel.tsx` |
| `.gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())` | `src/components/lux/layout/Sidebar.tsx` |
| `setTimeout(() => setCopiedLinkedin(false), 1500);` | `src/components/lux/lusha/CardNovaBusca.tsx` |
| `const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;` | `src/components/lux/lusha/historyUtils.ts` |
| `setTimeout(() => setCopied(false), 1500);` | `src/components/lux/lusha/oraculo/CopyIdButton.tsx` |
| `const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();` | `src/components/lux/monitoring/SlaTrendChart.tsx` |
| `const start = new Date(end.getTime() - Number(days) * 24 * 60 * 60 * 1000);` | `src/components/lux/monitoring/SourceComparisonReport.tsx` |
| `const timer = setTimeout(() => setParticles([]), 3000);` | `src/components/lux/onboarding/ConfettiEffect.tsx` |
| `setTimeout(() => setCopied(false), 2000);` | `src/components/lux/settings/MFASetup.tsx` |
| `const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();` | `src/components/lux/settings/RLSVerificationPanel.tsx` |
| `const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;` | `src/hooks/useInstagramResults.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useResilienceComparison.ts` |
| `const CORRELATION_WINDOW_MS = 5 * 60 * 1000; // 5 min` | `src/lib/orgErrorHandler.ts` |
| `setTimeout(() => navigate("/"), 2000);` | `src/pages/ResetPassword.tsx` |
| `export const APOLLO_CACHE_TTL_EMPTY_SECONDS = 24 * 60 * 60; // 24 horas` | `supabase/functions/_shared/apollo-cache.ts` |
| `export const APOLLO_CACHE_TTL_HIT_SECONDS = 7 * 24 * 60 * 60; // 7 dias` | `supabase/functions/_shared/apollo-cache.ts` |
| `export const APOLLO_COOLDOWN_FORBIDDEN_SECONDS = 6 * 60 * 60; // 6 horas` | `supabase/functions/_shared/apollo-cache.ts` |
| `export const UNSUBSCRIBE_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;` | `supabase/functions/_shared/descadastro.ts` |
| `const TRACKING_CLOCK_SKEW_SECONDS = 24 * 60 * 60;` | `supabase/functions/_shared/tracking-signature.ts` |
| `export const TRACKING_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;` | `supabase/functions/_shared/tracking-signature.ts` |
| `const DURACAO_PADRAO_MS = 30 * 60 * 1000;` | `supabase/functions/calendar-sync/calendario.ts` |
| `export const ESPERA_NOVA_TENTATIVA_MS = 60 * 60 * 1000;` | `supabase/functions/campaign-dispatch/envio.ts` |
| `const TTL_NOT_FOUND_MS = 24 * 60 * 60 * 1000; // 24h` | `supabase/functions/cnpj-enrich/index.ts` |
| `const TTL_SUCCESS_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias` | `supabase/functions/cnpj-enrich/index.ts` |
| `const TTL_NOT_FOUND_MS = 24 * 60 * 60 * 1000;` | `supabase/functions/cnpj-enrich-worker/index.ts` |
| `const TTL_SUCCESS_MS = 30 * 24 * 60 * 60 * 1000;` | `supabase/functions/cnpj-enrich-worker/index.ts` |
| `const CB_RESET_TIMEOUT = 60000; // 1 minuto` | `supabase/functions/gmaps-proxy/index.ts` |
| `new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/hubspot-sync/index.ts` |
| `const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/instagram-worker-health/index.ts` |
| `const desde30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/lead-score-ai/index.ts` |
| `await new Promise(r => setTimeout(r, 1500));` | `supabase/functions/lusha-search/index.ts` |
| `new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/pipedrive-sync/index.ts` |
| `new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/salesforce-sync/index.ts` |
| `const timeout = setTimeout(() => ctrl.abort(), 10000);` | `supabase/functions/webhook-dispatcher/index.ts` |
| `expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),` | `supabase/migrations/20260422201601_940b28cc-0f04-4a93-9866-11fd3d1edba5.sql` |
| `DELETE FROM public.idempotency_keys WHERE created_at < now() - interval '24 hours';` | `supabase/migrations/20260513140150_d44106d4-96e5-428a-912a-640f138f2e57.sql` |
| `DELETE FROM public.campaigns WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20260711153030_aa1d1717-df92-42e1-b3b4-639bb3547ce1.sql` |
| `DELETE FROM public.companies WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20260711153030_aa1d1717-df92-42e1-b3b4-639bb3547ce1.sql` |
| `DELETE FROM public.deals WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20260711153030_aa1d1717-df92-42e1-b3b4-639bb3547ce1.sql` |
| `DELETE FROM public.workflows WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20260711153030_aa1d1717-df92-42e1-b3b4-639bb3547ce1.sql` |
| `count(*) FILTER (WHERE failed_at >= now() - interval '24 hours')::bigint AS added_last_24h,` | `supabase/migrations/20260712195044_12db549b-7825-4961-a631-6d62b64c4e79.sql` |
| `count(*) FILTER (WHERE replayed_at >= now() - interval '24 hours')::bigint AS replayed_last_24h` | `supabase/migrations/20260712195044_12db549b-7825-4961-a631-6d62b64c4e79.sql` |
| `WHERE captured_at < now() - interval '30 days'` | `supabase/migrations/20260712195304_af0be010-9de3-4b89-a80b-ca8cd03fb754.sql` |
| `WHERE captured_at >= now() - interval '24 hours'` | `supabase/migrations/20260712195509_f5608513-95f0-4f4d-8157-5e5da2e7326e.sql` |
| `WHERE captured_at >= now() - interval '24 hours'` | `supabase/migrations/20260712195625_958a9a6c-29bf-4cb9-9188-cb2258d8656c.sql` |
| `WHERE captured_at >= now() - interval '24 hours'` | `supabase/migrations/20260712200213_b4344f28-90cf-4c1a-bdb9-2b6fdf0bc489.sql` |
| `WHERE captured_at < now() - interval '30 days'` | `supabase/migrations/20260712220855_4ed03020-3c5a-4753-b895-59fc25ee7447.sql` |
| `WHERE captured_at >= now() - interval '24 hours'` | `supabase/migrations/20260712220855_4ed03020-3c5a-4753-b895-59fc25ee7447.sql` |
| `RETURN QUERY SELECT (v_count <= _limit)::boolean, v_count, (v_window + interval '1 hour');` | `supabase/migrations/20260715170326_8df3cb34-aee7-4980-903a-e98875f35c75.sql` |
| `/ NULLIF(count(*) FILTER (WHERE created_at >= now() - interval '24 hours'), 0),` | `supabase/migrations/20260715170411_d78dbcae-7de5-419d-8e89-a88f64ad3211.sql` |
| `100.0 * count(*) FILTER (WHERE status = 'success' AND created_at >= now() - interval '24 hours')` | `supabase/migrations/20260715170411_d78dbcae-7de5-419d-8e89-a88f64ad3211.sql` |
| `count(*) FILTER (WHERE created_at >= now() - interval '24 hours') AS events_24h,` | `supabase/migrations/20260715170411_d78dbcae-7de5-419d-8e89-a88f64ad3211.sql` |
| `count(*) FILTER (WHERE status = 'error' AND created_at >= now() - interval '24 hours') AS errors_24h,` | `supabase/migrations/20260715170411_d78dbcae-7de5-419d-8e89-a88f64ad3211.sql` |
| `count(*) FILTER (WHERE status = 'success' AND created_at >= now() - interval '24 hours') AS success_24h,` | `supabase/migrations/20260715170411_d78dbcae-7de5-419d-8e89-a88f64ad3211.sql` |
| `/ NULLIF(count(*) FILTER (WHERE created_at >= now() - interval '24 hours'), 0),` | `supabase/migrations/20260715170429_60ef5195-eadf-4adc-843a-f23012c9aa3a.sql` |
| `100.0 * count(*) FILTER (WHERE status = 'success' AND created_at >= now() - interval '24 hours')` | `supabase/migrations/20260715170429_60ef5195-eadf-4adc-843a-f23012c9aa3a.sql` |
| `count(*) FILTER (WHERE created_at >= now() - interval '24 hours') AS events_24h,` | `supabase/migrations/20260715170429_60ef5195-eadf-4adc-843a-f23012c9aa3a.sql` |
| `count(*) FILTER (WHERE status = 'error' AND created_at >= now() - interval '24 hours') AS errors_24h,` | `supabase/migrations/20260715170429_60ef5195-eadf-4adc-843a-f23012c9aa3a.sql` |
| `count(*) FILTER (WHERE status = 'success' AND created_at >= now() - interval '24 hours') AS success_24h,` | `supabase/migrations/20260715170429_60ef5195-eadf-4adc-843a-f23012c9aa3a.sql` |
| `WHERE checked_at > now() - interval '2 hours'` | `supabase/migrations/20260715203137_54228599-d263-451d-953e-efa5710f18d7.sql` |
| `v_cooldown interval := interval '24 hours';` | `supabase/migrations/20260715203137_54228599-d263-451d-953e-efa5710f18d7.sql` |
| `count(*) FILTER (WHERE failed_at >= now() - interval '24 hours')::BIGINT,` | `supabase/migrations/20260721223228_9f320c24-b3f3-4067-9e70-b9924824f7c9.sql` |
| `count(*) FILTER (WHERE replayed_at >= now() - interval '24 hours')::BIGINT` | `supabase/migrations/20260721223228_9f320c24-b3f3-4067-9e70-b9924824f7c9.sql` |
| `WHERE q.updated_at >= now() - interval '24 hours'` | `supabase/migrations/20260722111704_d767ae92-d4c9-4722-b181-a07f63a8954d.sql` |
| `WHERE q.updated_at >= now() - interval '8 days' AND q.updated_at < now() - interval '24 hours'` | `supabase/migrations/20260722111704_d767ae92-d4c9-4722-b181-a07f63a8954d.sql` |
| `(public.sla_deadline(created_at, sla_seconds) <= now() + interval '30 seconds') AS breaching,` | `supabase/migrations/20260726154832_c0dc9709-892f-472b-ad37-30beedd48605.sql` |
| `(public.sla_deadline(created_at, sla_seconds) <= now() + interval '30 seconds') DESC,` | `supabase/migrations/20260726154832_c0dc9709-892f-472b-ad37-30beedd48605.sql` |
| `(public.sla_deadline(q.created_at, q.sla_seconds) <= now() + interval '30 seconds') DESC,` | `supabase/migrations/20260726154832_c0dc9709-892f-472b-ad37-30beedd48605.sql` |
| `DELETE FROM public.apollo_search_cache WHERE expires_at < now() - interval '7 days';` | `supabase/migrations/20260726202430_a6a7d5f4-f0a9-4d11-b9fe-c203c5f222e3.sql` |
| `DELETE FROM public.api_keys WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20261121083400_soft_delete_tabelas_negocio.sql` |
| `DELETE FROM public.campaigns WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20261121083400_soft_delete_tabelas_negocio.sql` |
| `DELETE FROM public.companies WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20261121083400_soft_delete_tabelas_negocio.sql` |
| `DELETE FROM public.deals WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20261121083400_soft_delete_tabelas_negocio.sql` |
| `DELETE FROM public.email_accounts WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20261121083400_soft_delete_tabelas_negocio.sql` |
| `DELETE FROM public.email_suppressions WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20261121083400_soft_delete_tabelas_negocio.sql` |
| `DELETE FROM public.webhooks WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20261121083400_soft_delete_tabelas_negocio.sql` |
| `DELETE FROM public.workflows WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';` | `supabase/migrations/20261121083400_soft_delete_tabelas_negocio.sql` |
| `RETURN QUERY SELECT (v_count <= _limit)::boolean, v_count, (v_window + interval '1 hour');` | `supabase/migrations/20261121120000_api_key_rate_limit.sql` |
| `and v_sh.last_contacted_at > now() - interval '30 days';` | `supabase/migrations/20261121193000_lead_scores_dashboard_layouts_deal_predictions_changelog.sql` |
| `(public.sla_deadline(q.created_at, q.sla_seconds) <= now() + interval '30 seconds') AS breaching,` | `supabase/migrations/20261122110000_fix_claim_instagram_job_window_lock.sql` |
| `ORDER BY (public.sla_deadline(q.created_at, q.sla_seconds) <= now() + interval '30 seconds') DESC,` | `supabase/migrations/20261122110000_fix_claim_instagram_job_window_lock.sql` |
| `and started_at >= now() - interval '30 days'` | `supabase/migrations/20261122210000_status_page.sql` |
| `count(*) filter (where created_at >= now() - interval '24 hours') as events_24h,` | `supabase/migrations/20261122210000_status_page.sql` |
| `where created_at >= now() - interval '7 days'` | `supabase/migrations/20261122210000_status_page.sql` |
| `where status in ('failed','dead') and created_at >= now() - interval '24 hours'` | `supabase/migrations/20261122210000_status_page.sql` |
| `_subject_user_id, _legal_basis, _notes, now() + interval '30 days'` | `supabase/migrations/20261122250000_dsar_lgpd.sql` |
| `interval '1 month'))::date as month_start` | `supabase/migrations/20261124000000_h37_company_analytics.sql` |
| `and created_at < now() - interval '1 hour';` | `supabase/migrations/20261124030000_d18_durable_workflow_execution.sql` |
| `locked_until = now() + interval '300 seconds',` | `supabase/migrations/20261124030000_d18_durable_workflow_execution.sql` |
| `(v_window + interval '1 hour');` | `supabase/migrations/20261124180000_api_key_auth_roundtrip_unico.sql` |
| `FOR v_rec IN SELECT DISTINCT organization_id, path FROM public.api_latency_snapshots WHERE captured_at >= now() - interval '24 hours' LOOP` | `supabase/migrations/20261124240000_api_alert_error_rate_5xx.sql` |
| `and n.created_at > now() - interval '1 hour'` | `supabase/migrations/20261125123000_cron_http_archive_7dias.sql` |
| `where a.response_created > now() - interval '15 minutes'` | `supabase/migrations/20261125123000_cron_http_archive_7dias.sql` |
| `where r.created > now() - interval '60 minutes'` | `supabase/migrations/20261125123000_cron_http_archive_7dias.sql` |
| `where response_created < now() - interval '7 days';` | `supabase/migrations/20261125123000_cron_http_archive_7dias.sql` |
| `where x.start_time between r.created - interval '10 seconds' and r.created + interval '2 seconds'` | `supabase/migrations/20261125123000_cron_http_archive_7dias.sql` |
| `(v_window + interval '1 hour');` | `supabase/migrations/20261126120000_quota_api_publica_por_organizacao.sql` |
| `AND created_at < now() - interval '1200 seconds'` | `supabase/migrations/20261126260000_reaper_filas_webhook_cnpj_bitrix.sql` |
| `AND updated_at < now() - interval '1800 seconds'` | `supabase/migrations/20261126260000_reaper_filas_webhook_cnpj_bitrix.sql` |
| `and n.created_at > now() - interval '12 hours'` | `supabase/migrations/20261130100000_alerta_cron_parado.sql` |
| `ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days');` | `supabase/migrations/20261202052000_survey_token_validade_tentativas.sql` |
| `expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 minutes')` | `supabase/migrations/20261202052200_oauth_state_nonces.sql` |
| `-- `DELETE FROM public.idempotency_keys WHERE created_at < now() - interval '24 hours'`` | `supabase/migrations/20261202053300_idempotency_keys_indice_created_at.sql` |
| `_due timestamptz := now() + interval '30 days';` | `supabase/migrations/20261202084000_direito_eliminacao_conta.sql` |
| `and started_at >= now() - interval '30 days'` | `supabase/migrations/20261202090000_status_page_incidente_publico.sql` |
| `count(*) filter (where created_at >= now() - interval '24 hours') as events_24h,` | `supabase/migrations/20261202090000_status_page_incidente_publico.sql` |
| `where created_at >= now() - interval '7 days'` | `supabase/migrations/20261202090000_status_page_incidente_publico.sql` |
| `where status in ('failed','dead') and created_at >= now() - interval '24 hours'` | `supabase/migrations/20261202090000_status_page_incidente_publico.sql` |
| `AND window_start < v_window - interval '7 days';` | `supabase/migrations/20261202132100_limite_requisicoes_funcoes_pagas.sql` |
| `RETURN QUERY SELECT (v_count <= _limit)::boolean, v_count, (v_window + interval '1 hour');` | `supabase/migrations/20261202132100_limite_requisicoes_funcoes_pagas.sql` |
| `and n.created_at > now() - interval '1 hour'` | `supabase/migrations/20261203150000_archive_cron_http_correlacao_eficiente.sql` |
| `max(created) + interval '2 seconds' as ate` | `supabase/migrations/20261203150000_archive_cron_http_correlacao_eficiente.sql` |
| `select min(created) - interval '10 seconds' as de,` | `supabase/migrations/20261203150000_archive_cron_http_correlacao_eficiente.sql` |
| `where a.response_created > now() - interval '15 minutes'` | `supabase/migrations/20261203150000_archive_cron_http_correlacao_eficiente.sql` |
| `where r.created > now() - interval '60 minutes'` | `supabase/migrations/20261203150000_archive_cron_http_correlacao_eficiente.sql` |
| `where response_created < now() - interval '7 days';` | `supabase/migrations/20261203150000_archive_cron_http_correlacao_eficiente.sql` |
| `where x.start_time between r.created - interval '10 seconds' and r.created + interval '2 seconds'` | `supabase/migrations/20261203150000_archive_cron_http_correlacao_eficiente.sql` |
| `(v_window + interval '1 hour');` | `supabase/migrations/20261205150000_lixeira_e_views_seguranca.sql` |
| `AND s.captured_at >= now() - interval '1 second'` | `supabase/migrations/20261205164000_dlq_monitoramento_sem_ponto_cego.sql` |
| `WHERE captured_at >= now() - interval '24 hours'` | `supabase/migrations/20261205164000_dlq_monitoramento_sem_ponto_cego.sql` |
| `COALESCE(d.due_at, d.created_at + interval '30 days'),` | `supabase/migrations/20261205171000_titular_ve_andamento_dsar.sql` |
| `ceil(extract(epoch FROM (COALESCE(d.due_at, d.created_at + interval '30 days') - now())) / 86400)::integer,` | `supabase/migrations/20261205171000_titular_ve_andamento_dsar.sql` |
| `_subject_user_id, _legal_basis, _notes, now() + interval '30 days',` | `supabase/migrations/20261206230000_dsar_campanha_e_scraping.sql` |
| `(v_window + interval '1 hour');` | `supabase/migrations/20261207160000_chave_excluida_nao_autentica.sql` |
| `and n.created_at > now() - interval '12 hours'` | `supabase/migrations/20261211230000_crons_parados_em_uma_passada.sql` |
| `and v_sh.last_contacted_at > now() - interval '30 days' then 1 else 0 end::numeric,` | `supabase/migrations/20261213200000_lead_score_modelo_treinado_i2.sql` |
| `locked_until = now() + interval '5 minutes',` | `supabase/migrations/20261214120000_e5_espera_real_entre_passos.sql` |
| `delete from public.api_keys where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.campaigns where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.companies where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.deals where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.email_accounts where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.email_suppressions where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.email_templates where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.scheduled_reports where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.stakeholders where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.webhooks where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.workflows where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261214130000_purge_ampliado_r1_5.sql` |
| `delete from public.api_keys where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.campaigns where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.companies where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.deals where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.email_accounts where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.email_suppressions where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.email_templates where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.message_channels where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.scheduled_reports where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.stakeholders where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.teams where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.webhooks where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `delete from public.workflows where deleted_at is not null and deleted_at < now() - interval '30 days';` | `supabase/migrations/20261216010000_lixeira_templates_relatorios.sql` |
| `interval '1 day'` | `supabase/migrations/20261217030000_serie_real_do_painel_a088.sql` |
| `WHERE q.updated_at >= now() - interval '24 hours'` | `supabase/migrations/20261217230700_funcao_privilegiada_revalida_organizacao_a011.sql` |
| `WHERE q.updated_at >= now() - interval '8 days' AND q.updated_at < now() - interval '24 hours'` | `supabase/migrations/20261217230700_funcao_privilegiada_revalida_organizacao_a011.sql` |
| `and v_sh.last_contacted_at > now() - interval '30 days';` | `supabase/migrations/20261217230700_funcao_privilegiada_revalida_organizacao_a011.sql` |
| `AND s.captured_at >= now() - interval '1 second'` | `supabase/migrations/20261217230800_trava_central_sem_fail_open_a014.sql` |
| `FOR v_rec IN SELECT DISTINCT organization_id, path FROM public.api_latency_snapshots WHERE captured_at >= now() - interval '24 hours' LOOP` | `supabase/migrations/20261217230800_trava_central_sem_fail_open_a014.sql` |
| `WHERE captured_at < now() - interval '30 days'` | `supabase/migrations/20261217230800_trava_central_sem_fail_open_a014.sql` |
| `WHERE captured_at >= now() - interval '24 hours'` | `supabase/migrations/20261217230800_trava_central_sem_fail_open_a014.sql` |
| `WHERE q.updated_at >= now() - interval '24 hours'` | `supabase/migrations/20261217230900_aviso_de_plataforma_com_organizacao_a032.sql` |
| `WHERE q.updated_at >= now() - interval '8 days' AND q.updated_at < now() - interval '24 hours'` | `supabase/migrations/20261217230900_aviso_de_plataforma_com_organizacao_a032.sql` |
| `AND created_at < now() - interval '1200 seconds'` | `supabase/migrations/20261217233000_a049_reaper_grava_na_fila_de_erros.sql` |
| `AND updated_at < now() - interval '1800 seconds'` | `supabase/migrations/20261217233000_a049_reaper_grava_na_fila_de_erros.sql` |
| `AND created_at < now() - interval '1200 seconds'` | `supabase/migrations/20261223010000_reaper_destrava_envio_ao_funil_proprio.sql` |
| `AND updated_at < now() - interval '1800 seconds'` | `supabase/migrations/20261223010000_reaper_destrava_envio_ao_funil_proprio.sql` |
| `WHERE a.created_at > now() - interval '30 days'` | `supabase/migrations/20261223050000_public_api_plataforma_de_automacao.sql` |
| `AND a.created_at > now() - interval '15 minutes'` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `AND a.created_at BETWEEN u.last_sign_in_at - interval '3 minutes'` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `AND a.created_at BETWEEN v_login.last_sign_in_at - interval '3 minutes'` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `AND a.created_at BETWEEN v_sessao.created_at - interval '3 minutes'` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `AND u.last_sign_in_at + interval '5 seconds')` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `AND v_login.last_sign_in_at + interval '5 seconds'` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `AND v_sessao.created_at + interval '5 seconds'` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `WHERE resultado = 'pendente' AND created_at < now() - interval '3 minutes';` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `WHERE s.created_at > now() - interval '7 days'` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `WHERE u.last_sign_in_at > now() - interval '1 day'` | `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql` |
| `(v_window + interval '1 hour');` | `supabase/migrations/20261223210000_quota_api_publica_por_plano_g4.sql` |
| `and n.created_at > now() - interval '12 hours'` | `supabase/migrations/20261227134009_cron_parado_sem_alarme_falso_e037.sql` |
| `(v_window + interval '1 hour');` | `supabase/migrations/20261227134011_trafego_de_teste_fora_do_consumo_da_api_e149.sql` |
| `and x.start_time between r.created - interval '10 seconds' and r.created + interval '2 seconds'` | `supabase/migrations/20261227140540_aviso_de_rotina_com_erro_pela_rotina_certa_e132.sql` |
| `interval '1 hour' as silencio,` | `supabase/migrations/20261227140540_aviso_de_rotina_com_erro_pela_rotina_certa_e132.sql` |
| `interval '12 hours',` | `supabase/migrations/20261227140540_aviso_de_rotina_com_erro_pela_rotina_certa_e132.sql` |
| `max(created) + interval '2 seconds' as ate` | `supabase/migrations/20261227140540_aviso_de_rotina_com_erro_pela_rotina_certa_e132.sql` |
| `select min(created) - interval '10 seconds' as de,` | `supabase/migrations/20261227140540_aviso_de_rotina_com_erro_pela_rotina_certa_e132.sql` |
| `where a.response_created > now() - interval '15 minutes'` | `supabase/migrations/20261227140540_aviso_de_rotina_com_erro_pela_rotina_certa_e132.sql` |
| `where created_at < now() - interval '7 days';` | `supabase/migrations/20261227140540_aviso_de_rotina_com_erro_pela_rotina_certa_e132.sql` |
| `where r.created > now() - interval '60 minutes'` | `supabase/migrations/20261227140540_aviso_de_rotina_com_erro_pela_rotina_certa_e132.sql` |
| `where response_created < now() - interval '7 days';` | `supabase/migrations/20261227140540_aviso_de_rotina_com_erro_pela_rotina_certa_e132.sql` |
| `_subject_user_id, _legal_basis, _notes, now() + interval '30 days',` | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `and n.created_at > now() - interval '1 hour'` | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `max(created) + interval '2 seconds' as ate` | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `select min(created) - interval '10 seconds' as de,` | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `where a.response_created > now() - interval '15 minutes'` | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `where r.created > now() - interval '60 minutes'` | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `where response_created < now() - interval '7 days';` | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `where x.start_time between r.created - interval '10 seconds' and r.created + interval '2 seconds'` | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |
| `IF EXISTS (SELECT 1 FROM public.auth_rate_limits WHERE last_attempt < now() - interval '24 hours')` | `supabase/volta/20270102010000_limpezas_guardam_copia_e090.volta.sql` |
| `OR EXISTS (SELECT 1 FROM public.api_org_rate_limits WHERE window_start < now() - interval '7 days')` | `supabase/volta/20270102010000_limpezas_guardam_copia_e090.volta.sql` |
| `OR EXISTS (SELECT 1 FROM public.api_rate_limits WHERE window_start < now() - interval '7 days')` | `supabase/volta/20270102010000_limpezas_guardam_copia_e090.volta.sql` |
| `OR EXISTS (SELECT 1 FROM public.oracle_rate_limits WHERE window_start < now() - interval '7 days') THEN` | `supabase/volta/20270102010000_limpezas_guardam_copia_e090.volta.sql` |

### H.3 Limites de paginação

| Limite | Arquivo |
|---|---|
| 5 | `src/components/lux/AutomationsList.tsx` |
| 5 | `src/components/lux/CommandPalette.tsx` |
| 200 | `src/components/lux/CompanyPicker.tsx` |
| 1 | `src/components/lux/EditCompanyDialog.tsx` |
| 10 | `src/components/lux/ICPConfigView.tsx` |
| 1 | `src/components/lux/LushaIntelligenceView.tsx` |
| 50 | `src/components/lux/NotificationsPanel.tsx` |
| 500 | `src/components/lux/OrgViolationsView.tsx` |
| 10 | `src/components/lux/ScrapeResultsView.tsx` |
| 500 | `src/components/lux/ScrapeResultsView.tsx` |
| 0 | `src/components/lux/StakeholderFinderView.tsx` |
| 1000 | `src/components/lux/analytics/useAtribuicao.ts` |
| 20000 | `src/components/lux/analytics/useAtribuicao.ts` |
| 20000 | `src/components/lux/analytics/useCohort.ts` |
| 20000 | `src/components/lux/analytics/usePipelineFunnel.ts` |
| 500 | `src/components/lux/campaigns/CampaignRecipientsDrawer.tsx` |
| 100 | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx` |
| 50 | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx` |
| 5 | `src/components/lux/companies/ImportCompaniesDialog.tsx` |
| 0 | `src/components/lux/lusha/SessionsPanel.tsx` |
| 200 | `src/components/lux/lusha/historyQuery.ts` |
| 1000 | `src/components/lux/monitoring/AutomationStatusPanel.tsx` |
| 25 | `src/components/lux/monitoring/AutomationStatusPanel.tsx` |
| 20 | `src/components/lux/monitoring/ChaosEngineeringPanel.tsx` |
| 1000 | `src/components/lux/monitoring/ExecucoesTab.tsx` |
| 100 | `src/components/lux/monitoring/JobDetailsSheet.tsx` |
| 1 | `src/components/lux/monitoring/MultiQueueResilienceCard.tsx` |
| 5000 | `src/components/lux/monitoring/MultiQueueResilienceCard.tsx` |
| 200 | `src/components/lux/monitoring/QaHistoryPanel.tsx` |
| 30 | `src/components/lux/monitoring/RetryPolicyAdvisoriesPanel.tsx` |
| 1 | `src/components/lux/monitoring/SlaAlertSettingsCard.tsx` |
| 8 | `src/components/lux/monitoring/SlaCompliancePanel.tsx` |
| 1000 | `src/components/lux/monitoring/SlaHistoryCard.tsx` |
| 20 | `src/components/lux/monitoring/VaultCookiesPanel.tsx` |
| 50 | `src/components/lux/monitoring/VaultCookiesPanel.tsx` |
| 60 | `src/components/lux/monitoring/VaultCookiesPanel.tsx` |
| 20 | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| 50 | `src/components/lux/settings/RLSVerificationPanel.tsx` |
| 500 | `src/components/lux/stakeholders/StakeholderEditDialog.tsx` |
| 30 | `src/components/lux/workflows/RunHistoryDrawer.tsx` |
| 120 | `src/hooks/useAuditLogStreams.ts` |
| 1000 | `src/hooks/useAuditTrail.ts` |
| 200 | `src/hooks/useAutomationLogs.ts` |
| 120 | `src/hooks/useAutomationsMonitor.ts` |
| 200 | `src/hooks/useAutomationsMonitor.ts` |
| 500 | `src/hooks/useAutomationsMonitor.ts` |
| 20 | `src/hooks/useChangelog.ts` |
| 10 | `src/hooks/useCompanyDetails.ts` |
| 20 | `src/hooks/useCompanyDetails.ts` |
| 200 | `src/hooks/useCompanyDetails.ts` |
| 40 | `src/hooks/useCompanyDetails.ts` |
| 60 | `src/hooks/useCompanyDetails.ts` |
| 50 | `src/hooks/useCompanyLifecycle.ts` |
| 300 | `src/hooks/useCompanySocialSignals.ts` |
| 50 | `src/hooks/useConsentimento.ts` |
| 1 | `src/hooks/useContaDeEnvio.ts` |
| 120 | `src/hooks/useContactTimeline.ts` |
| 40 | `src/hooks/useContactTimeline.ts` |
| 60 | `src/hooks/useContactTimeline.ts` |
| 80 | `src/hooks/useContactTimeline.ts` |
| 10 | `src/hooks/useDashboardData.ts` |
| 50 | `src/hooks/useOAuthSandboxSnapshots.ts` |
| 50 | `src/hooks/usePartitionAdvisories.ts` |
| 1 | `src/hooks/useReaperAlertSettings.ts` |
| 20 | `src/hooks/useScheduledReports.ts` |
| 200 | `src/hooks/useScrapeQueue.ts` |
| 1 | `src/hooks/useWarmupProfile.ts` |
| 50 | `src/hooks/useWebhooks.ts` |
| 500 | `src/hooks/useWebhooks.ts` |
| 1 | `src/pages/Monitoring.tsx` |
| 1 | `supabase/functions/_shared/companies-upsert.ts` |
| 1 | `supabase/functions/_shared/crm-funil.ts` |
| 20 | `supabase/functions/_shared/crm-funil.ts` |
| 500 | `supabase/functions/_shared/crm-funil.ts` |
| 1 | `supabase/functions/_shared/email-da-organizacao.ts` |
| 1 | `supabase/functions/_shared/registro-de-pulo-do-relatorio.ts` |
| 1 | `supabase/functions/_shared/scrape-results-save.ts` |
| 1 | `supabase/functions/ai-agent/index.ts` |
| 10 | `supabase/functions/ai-agent/index.ts` |
| 5 | `supabase/functions/ai-agent/index.ts` |
| 1 | `supabase/functions/campaign-dispatch/index.ts` |
| 0 | `supabase/functions/campaign-enqueue-recipients/index.ts` |
| 1000 | `supabase/functions/cnpj-settings-status/index.ts` |
| 1 | `supabase/functions/dlq-alerts/index.ts` |
| 1 | `supabase/functions/error-report/index.ts` |
| 1 | `supabase/functions/extension-ingest/index.ts` |
| 1 | `supabase/functions/gmaps-proxy/index.ts` |
| 10 | `supabase/functions/gmaps-proxy/index.ts` |
| 1 | `supabase/functions/health/index.ts` |
| 0 | `supabase/functions/hubspot-sync/index.ts` |
| 1 | `supabase/functions/instagram-enqueue/index.ts` |
| 10 | `supabase/functions/instagram-worker-health/index.ts` |
| 10 | `supabase/functions/lead-score-ai/index.ts` |
| 5 | `supabase/functions/lead-score-ai/index.ts` |
| 1 | `supabase/functions/lusha-decision-makers/index.ts` |
| 1 | `supabase/functions/lusha-search/index.ts` |
| 2000 | `supabase/functions/oracle-search-decisors/index.ts` |
| 100 | `supabase/functions/pipedrive-sync/index.ts` |
| 50 | `supabase/functions/qa-ingest-run/index.ts` |
| 1 | `supabase/functions/reaper-alerts/index.ts` |
| 5000 | `supabase/functions/retry-policy-tuner/index.ts` |
| 1 | `supabase/functions/rls-tests/index.ts` |
| 100 | `supabase/functions/salesforce-sync/index.ts` |
| 1 | `supabase/functions/sla-alerts/index.ts` |
| 1 | `supabase/functions/sla-auto-tune/index.ts` |
| 1 | `supabase/functions/technographics-detect/index.ts` |
| 1 | `supabase/functions/track-click/index.ts` |
| 1 | `supabase/functions/web-scrape-discover/index.ts` |
| 1 | `supabase/functions/web-scrape-enqueue/index.ts` |
| 1 | `supabase/functions/workflow-engine/execucao.ts` |
| 200 | `supabase/functions/workflow-engine/execucao.ts` |
| 5 | `supabase/functions/workflow-engine/execucao.ts` |
| 500 | `supabase/functions/workflow-engine/execucao.ts` |
| 1 | `supabase/functions/workflow-engine/index.ts` |
| 200 | `supabase/migrations/20261202053400_indices_liderados_por_organizacao.sql` |
| 50 | `supabase/migrations/20261202053400_indices_liderados_por_organizacao.sql` |

## I. Regras implícitas em mensagens de erro/validação

| Mensagem | Arquivo |
|---|---|
| sessao nao foi aceita: a pagina ficou em ${url.pathname}${url.search}.  | `e2e/helpers/auth.ts` |
| [lushaMocks] mock  | `e2e/helpers/lushaMocks.ts` |
| Login E2E falhou para ${creds.email}: ${error.message} | `e2e/helpers/supabase.ts` |
| Login E2E por credencial de servidor falhou para ${creds.email}: ${error?.message ??  | `e2e/helpers/supabase.ts` |
| Sessao E2E nao aplicada para ${creds.email}: ${error.message} | `e2e/helpers/supabase.ts` |
| [e2e] defina ${names.join( | `e2e/helpers/supabase.ts` |
| [e2e] não foi possível falar com o backend (código ${error.code ??  | `e2e/helpers/supabase.ts` |
| ${label} falhou com exit ${result.status}: ${normalizeWhitespace(result.stderr)} | `scripts/ci/lint-ratchet.mjs` |
| --base nao combina com --staged. | `scripts/ci/lint-ratchet.mjs` |
| --base nao combina com --update-baseline. | `scripts/ci/lint-ratchet.mjs` |
| --staged nao combina com --update-baseline. | `scripts/ci/lint-ratchet.mjs` |
| Argumento desconhecido: ${argument} | `scripts/ci/lint-ratchet.mjs` |
| Baseline ESLint invalido ou com schema diferente de ${SCHEMA_VERSION}. | `scripts/ci/lint-ratchet.mjs` |
| ESLint falhou com exit ${result.status}: ${normalizeWhitespace(result.stderr)} | `scripts/ci/lint-ratchet.mjs` |
| ESLint local nao encontrado. Execute a instalacao das dependencias primeiro. | `scripts/ci/lint-ratchet.mjs` |
| ESLint nao produziu JSON valido: ${error.message} | `scripts/ci/lint-ratchet.mjs` |
| Entrada invalida no relatorio JSON do ESLint. | `scripts/ci/lint-ratchet.mjs` |
| Nao foi possivel ler ${description} em ${filePath}: ${error.message} | `scripts/ci/lint-ratchet.mjs` |
| O ESLint ou eslint.config.js mudou desde a geracao do baseline. Revise a mudanca e regenere o baseline. | `scripts/ci/lint-ratchet.mjs` |
| O relatorio do ESLint deve ser um array JSON. | `scripts/ci/lint-ratchet.mjs` |
| Valor ausente para ${argument}. | `scripts/ci/lint-ratchet.mjs` |
| ripgrep (rg) falhou com exit ${status}; o inventário não foi gerado. | `scripts/inventario/gerar-repo.mjs` |
| ripgrep (rg) não encontrado; o inventário não pode ser gerado com segurança. | `scripts/inventario/gerar-repo.mjs` |
| GitHub respondeu ${r.status} em ${caminho} | `scripts/inventario/producao-x-main.mjs` |
| project_id não encontrado em supabase/config.toml | `scripts/inventario/producao-x-main.mjs` |
| uso: producao-x-main.mjs <registro.json> | `scripts/inventario/producao-x-main.mjs` |
| caminho de  | `scripts/lib/seguranca-processo.mjs` |
| comando nao encontrado no PATH:  | `scripts/lib/seguranca-processo.mjs` |
| failed | `scripts/maintenance/lib.mjs` |
| missing_dependencies | `scripts/maintenance/lib.mjs` |
| skipped_busy | `scripts/maintenance/lib.mjs` |
| blocked_network_sandbox | `scripts/maintenance/run.mjs` |
| pending_patch | `scripts/maintenance/run.mjs` |
| ESLint encontrou erro de analise; correcao interrompida. | `scripts/staged-autofix/run.mjs` |
| Nenhum arquivo staged recebido. | `scripts/staged-autofix/run.mjs` |
| O teste offline não permite consultas ao banco | `scripts/supabase_snapshot/test_snapshot.py` |
| banco indisponível na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| catálogo indisponível na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| permission denied for schema auth | `scripts/supabase_snapshot/test_snapshot.py` |
| relation  | `scripts/supabase_snapshot/test_snapshot.py` |
| statement timeout simulado | `scripts/supabase_snapshot/test_snapshot.py` |
| view removida depois da consulta ao catálogo | `scripts/supabase_snapshot/test_snapshot.py` |
| view sem permissão na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| ; import { ShieldCheck, AlertCircle, RefreshCw } from  | `src/components/auth/MFAVerify.tsx` |
|            className= | `src/components/automation/WorkflowEditor.tsx` |
| Erro ao limpar | `src/components/lux/AIAgentView.tsx` |
| Not authenticated | `src/components/lux/AIAgentView.tsx` |
| Corrija os campos inválidos | `src/components/lux/AddCompanyDialog.tsx` |
| Erro ao criar empresa | `src/components/lux/AddCompanyDialog.tsx` |
| Erro ao exportar | `src/components/lux/AnalyticsView.tsx` |
| Erro ao exportar planilha | `src/components/lux/AnalyticsView.tsx` |
| Campanha concluida nao volta a ativa. Para disparar de novo, duplique a campanha. | `src/components/lux/CampaignsView.tsx` |
| Erro ao alternar status | `src/components/lux/CampaignsView.tsx` |
| Erro ao atualizar | `src/components/lux/CampaignsView.tsx` |
| Erro ao remover a campanha | `src/components/lux/CampaignsView.tsx` |
| Erro no envio | `src/components/lux/CampaignsView.tsx` |
| Endereco nao encontrado | `src/components/lux/CompaniesMapView.tsx` |
| Falha ao buscar o endereco | `src/components/lux/CompaniesMapView.tsx` |
| Nao foi possivel geocodificar as empresas | `src/components/lux/CompaniesMapView.tsx` |
| Empresa não encontrada | `src/components/lux/CompaniesView.tsx` |
| Erro ao enriquecer | `src/components/lux/CompaniesView.tsx` |
| Erro ao remover | `src/components/lux/CompaniesView.tsx` |
| Erro na exportação | `src/components/lux/CompaniesView.tsx` |
| Nada para exportar | `src/components/lux/CompaniesView.tsx` |
| Não é possível ${action} um registro de outra organização. | `src/components/lux/CompaniesView.tsx` |
| Organização não carregada | `src/components/lux/CompaniesView.tsx` |
| CNPJ não cadastrado | `src/components/lux/CompanyDetailModal.tsx` |
| Empresa sem site | `src/components/lux/CompanyDetailModal.tsx` |
| Enriquecimento indisponível | `src/components/lux/CompanyDetailModal.tsx` |
| Erro ao enriquecer | `src/components/lux/CompanyDetailModal.tsx` |
| Erro ao enviar ao CRM | `src/components/lux/CompanyDetailModal.tsx` |
| Esta empresa foi alterada por outra pessoa enquanto você enriquecia. Reabra o cadastro e tente novamente. | `src/components/lux/CompanyDetailModal.tsx` |
| O CRM recusou o envio. Confira a conexão do HubSpot nas integrações. | `src/components/lux/CompanyDetailModal.tsx` |
| Organização não selecionada | `src/components/lux/CompanyDetailModal.tsx` |
| Sem e-mail | `src/components/lux/CompanyDetailModal.tsx` |
| Site indisponível | `src/components/lux/CompanyDetailModal.tsx` |
|          >           <RadioTower className= | `src/components/lux/ConnectionStatus.tsx` |
|          >           <WifiOff className= | `src/components/lux/ConnectionStatus.tsx` |
|              className= | `src/components/lux/EditCompanyDialog.tsx` |
| Corrija os campos inválidos | `src/components/lux/EditCompanyDialog.tsx` |
| Empresa salva, mas não entrou na fila de enriquecimento | `src/components/lux/EditCompanyDialog.tsx` |
| Erro ao atualizar | `src/components/lux/EditCompanyDialog.tsx` |
| Organização ativa alterada | `src/components/lux/EditCompanyDialog.tsx` |
| Organização incompatível | `src/components/lux/EditCompanyDialog.tsx` |
| Organização não carregada | `src/components/lux/EditCompanyDialog.tsx` |
| Não foi possível salvar o preço: ${e.message} | `src/components/lux/EnrichmentCostPanel.tsx` |
| Selecione uma organização para cadastrar o preço. | `src/components/lux/EnrichmentCostPanel.tsx` |
|              >               {/* Glow effect */}               <div className= | `src/components/lux/ErrorBoundary.tsx` |
|        className= | `src/components/lux/FalhaDaTela.tsx` |
| Corrija os campos | `src/components/lux/GmapsScraperView.tsx` |
| Falha ao cancelar: ${err.message} | `src/components/lux/GmapsScraperView.tsx` |
| Falha ao criar job: ${err.message} | `src/components/lux/GmapsScraperView.tsx` |
| Falha ao deletar: ${err.message} | `src/components/lux/GmapsScraperView.tsx` |
| Falha ao exportar: ${err.message} | `src/components/lux/GmapsScraperView.tsx` |
| Falha ao importar: ${err.message} | `src/components/lux/GmapsScraperView.tsx` |
| Erro ao atualizar | `src/components/lux/IntentSignalsView.tsx` |
| Erro ao coletar notícias | `src/components/lux/IntentSignalsView.tsx` |
| Erro ao detectar | `src/components/lux/IntentSignalsView.tsx` |
| Erro ao remover o sinal | `src/components/lux/IntentSignalsView.tsx` |
|            className= | `src/components/lux/LushaIntelligenceView.tsx` |
| ${msg} Você poderá tentar novamente em ${wait}s. | `src/components/lux/LushaIntelligenceView.tsx` |
| Domínio inválido | `src/components/lux/LushaIntelligenceView.tsx` |
| Domínio obrigatório | `src/components/lux/LushaIntelligenceView.tsx` |
| Erro na busca | `src/components/lux/LushaIntelligenceView.tsx` |
| Erro na busca por domínio | `src/components/lux/LushaIntelligenceView.tsx` |
| Sessão expirada. Faça login novamente. | `src/components/lux/LushaIntelligenceView.tsx` |
| Não foi possível apagar as notificações | `src/components/lux/NotificationsPanel.tsx` |
| Não foi possível remover a notificação | `src/components/lux/NotificationsPanel.tsx` |
|              aria-live= | `src/components/lux/OrgErrorBanner.tsx` |
| Falha ao excluir: ${err instanceof Error ? err.message :  | `src/components/lux/OrgProxiesView.tsx` |
| Falha: ${err instanceof Error ? err.message :  | `src/components/lux/OrgProxiesView.tsx` |
| ; import { EmptyState } from  | `src/components/lux/OrgViolationsView.tsx` |
| E-mail invalido | `src/components/lux/OrganizationsView.tsx` |
| Erro ao criar | `src/components/lux/OrganizationsView.tsx` |
| Erro ao excluir workspace | `src/components/lux/OrganizationsView.tsx` |
| Erro ao reenviar | `src/components/lux/OrganizationsView.tsx` |
| Erro ao transferir | `src/components/lux/OrganizationsView.tsx` |
| Falha ao alterar papel | `src/components/lux/OrganizationsView.tsx` |
| Falha ao revogar | `src/components/lux/OrganizationsView.tsx` |
| Informe o e-mail | `src/components/lux/OrganizationsView.tsx` |
| Nada para exportar | `src/components/lux/OrganizationsView.tsx` |
| Nome muito curto | `src/components/lux/OrganizationsView.tsx` |
| Falha: ${msg} | `src/components/lux/PlacesApiNewToggle.tsx` |
| Falha ao salvar proxy: ${msg} | `src/components/lux/ProxyFormDialog.tsx` |
| Erro ao excluir | `src/components/lux/RecycleBinView.tsx` |
| Erro ao restaurar | `src/components/lux/RecycleBinView.tsx` |
| Erro ao converter | `src/components/lux/ScrapeResultsView.tsx` |
| Falha ao baixar | `src/components/lux/ScrapeResultsView.tsx` |
| Falha na exportacao | `src/components/lux/ScrapeResultsView.tsx` |
| Selecione um job | `src/components/lux/ScrapeResultsView.tsx` |
| Sessao expirada - entre novamente. | `src/components/lux/ScrapeResultsView.tsx` |
| A senha deve ter pelo menos 8 caracteres. | `src/components/lux/SettingsView.tsx` |
| As senhas não coincidem. | `src/components/lux/SettingsView.tsx` |
| Erro ao salvar | `src/components/lux/SettingsView.tsx` |
| Não foi possível reiniciar o tour | `src/components/lux/SettingsView.tsx` |
| Erro ao abrir stakeholder | `src/components/lux/StakeholderFinderView.tsx` |
| Erro no score IA | `src/components/lux/StakeholderFinderView.tsx` |
| Stakeholder não encontrado | `src/components/lux/StakeholderFinderView.tsx` |
| Erro ao executar | `src/components/lux/WorkflowsView.tsx` |
| Erro ao ligar ou desligar o fluxo | `src/components/lux/WorkflowsView.tsx` |
| Erro ao remover o workflow | `src/components/lux/WorkflowsView.tsx` |
| Erro ao salvar a agenda | `src/components/lux/WorkflowsView.tsx` |
| Erro ao salvar os gatilhos | `src/components/lux/WorkflowsView.tsx` |
| Não foi possível alterar a política: ${mensagem} | `src/components/lux/admin/MfaDaPlataformaCard.tsx` |
| Não foi possível apagar a novidade | `src/components/lux/admin/NovidadesAdminCard.tsx` |
| Não foi possível salvar a novidade | `src/components/lux/admin/NovidadesAdminCard.tsx` |
| Não foi possível conceder o papel | `src/components/lux/admin/PapeisGlobaisCard.tsx` |
| Não foi possível revogar o papel | `src/components/lux/admin/PapeisGlobaisCard.tsx` |
| Organizacao ativa nao definida | `src/components/lux/analytics/useAnalyticsData.ts` |
| Organizacao ativa nao definida | `src/components/lux/analytics/useAtribuicao.ts` |
| Organizacao ativa nao definida | `src/components/lux/analytics/usePipelineFunnel.ts` |
|        aria-live= | `src/components/lux/auth/RateLimitWarning.tsx` |
|  className= | `src/components/lux/auth/VerificacaoAntirrobo.tsx` |
| Falha ao escrever os e-mails | `src/components/lux/campaigns/BulkEmailWriter.tsx` |
| Campanha não selecionada | `src/components/lux/campaigns/CampaignRecipientsDrawer.tsx` |
| Erro ao montar a lista | `src/components/lux/campaigns/CampaignRecipientsDrawer.tsx` |
| Erro ao remover | `src/components/lux/campaigns/CampaignRecipientsDrawer.tsx` |
| Erro ao salvar o texto | `src/components/lux/campaigns/CampaignRecipientsDrawer.tsx` |
| Não foi possível reescrever | `src/components/lux/campaigns/CampaignRecipientsDrawer.tsx` |
| Não foi possível resolver a revisão | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx` |
| CSV vazio ou sem linhas de dados. | `src/components/lux/companies/ImportCompaniesDialog.tsx` |
| Erro na importação | `src/components/lux/companies/ImportCompaniesDialog.tsx` |
| Nenhuma organização ativa. | `src/components/lux/companies/ImportCompaniesDialog.tsx` |
| Empresa foi atualizada por outra pessoa | `src/components/lux/company-detail/FirmographicsPanel.tsx` |
| Falha ao salvar firmographics | `src/components/lux/company-detail/FirmographicsPanel.tsx` |
| Nao foi possivel consultar o CNPJ | `src/components/lux/company-detail/FirmographicsPanel.tsx` |
| Sem CNPJ cadastrado | `src/components/lux/company-detail/FirmographicsPanel.tsx` |
| Não foi possível registrar | `src/components/lux/company-detail/tabs/ConsentTab.tsx` |
| Nao foi possivel enfileirar a coleta | `src/components/lux/company-detail/tabs/SocialTab.tsx` |
| Escreva o texto ou anexe o áudio da ligação | `src/components/lux/deals/DealDetailDrawer.tsx` |
| Não foi possível analisar a conversa | `src/components/lux/deals/DealDetailDrawer.tsx` |
| Não foi possível ler o arquivo de áudio | `src/components/lux/deals/DealDetailDrawer.tsx` |
| Não foi possível sincronizar a agenda | `src/components/lux/deals/DealTasksPanel.tsx` |
| Não foi possível copiar | `src/components/lux/integrations/AuthUrlConfirmDialog.tsx` |
| Dê um nome ao link | `src/components/lux/integrations/BiEmbedPanel.tsx` |
| Nao foi possivel copiar | `src/components/lux/integrations/BiEmbedPanel.tsx` |
| ; import { Loader2, ShieldCheck, AlertCircle } from  | `src/components/lux/integrations/DeliverabilityCheckDialog.tsx` |
| No account | `src/components/lux/integrations/DisconnectAccountDialog.tsx` |
| Falha ao exportar. | `src/components/lux/integrations/DryRunLogsPanel.tsx` |
| ${acc.email} — ${info.description} ${info.actionHint} | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| Apenas administradores podem conectar caixas compartilhadas (scope organization). | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| Apenas administradores podem converter caixas compartilhadas. | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| Apenas administradores podem promover uma caixa para compartilhada. | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| Apenas administradores podem sincronizar caixas compartilhadas da organização. | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| Falha ao conectar | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| Falha ao converter | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| Não autenticado. | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| Permissão negada | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| Não consegui copiar ${rotulo} | `src/components/lux/integrations/LinkedInExtensionPanel.tsx` |
| Não foi possível copiar | `src/components/lux/integrations/OAuthSandboxPanel.tsx` |
| Validação falhou | `src/components/lux/integrations/OAuthSandboxPanel.tsx` |
| Falha ao salvar | `src/components/lux/integrations/OAuthSnapshotsPanel.tsx` |
| Informe um nome | `src/components/lux/integrations/OAuthSnapshotsPanel.tsx` |
| Não foi possível copiar | `src/components/lux/integrations/RedirectUriChecklist.tsx` |
| Falha ao copiar | `src/components/lux/lusha/CardNovaBusca.tsx` |
| Falha na permutação: ${e.message} | `src/components/lux/lusha/EmailVerifyBadge.tsx` |
|          aria-live= | `src/components/lux/lusha/OracleV2ErrorBoundary.tsx` |
|                className= | `src/components/lux/lusha/SessionsPanel.tsx` |
| ${session.company_name}: ${msg} | `src/components/lux/lusha/SessionsPanel.tsx` |
| Falha ao copiar | `src/components/lux/lusha/historico/HistoricoDeBuscasCard.tsx` |
| Falha ao remover | `src/components/lux/lusha/historico/useHistoricoDeBuscas.ts` |
| Notificações indisponíveis | `src/components/lux/lusha/notificacoes/preferenciasDeNotificacao.ts` |
| Não foi possível copiar. Copie manualmente. | `src/components/lux/lusha/oraculo/CopyIdButton.tsx` |
|        aria-live= | `src/components/lux/lusha/oraculo/VaultHealthBanner.tsx` |
| Erro ao ligar ou desligar o chaos | `src/components/lux/monitoring/ChaosEngineeringPanel.tsx` |
| Falha no replay: ${err instanceof Error ? err.message : String(err)} | `src/components/lux/monitoring/DLQReplayPanel.tsx` |
| Selecione uma organização ativa. | `src/components/lux/monitoring/DLQReplayPanel.tsx` |
| Falha ao reprocessar: ${err instanceof Error ? err.message :  | `src/components/lux/monitoring/DlqTriageView.tsx` |
| Entre para continuar | `src/components/lux/monitoring/ExecucoesTab.tsx` |
| Erro ao cancelar | `src/components/lux/monitoring/ExecucoesTab.tsx` |
| Erro ao exportar | `src/components/lux/monitoring/ExecucoesTab.tsx` |
| Erro ao tentar de novo | `src/components/lux/monitoring/ExecucoesTab.tsx` |
| ; import {   Camera,   CheckCircle2,   XCircle,   AlertTriangle,   RefreshCw,   Key,   ExternalLink,   Loader2,   Info, } from  | `src/components/lux/monitoring/InstagramConnectionPanel.tsx` |
| ; import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from  | `src/components/lux/monitoring/InstagramEnqueuePanel.tsx` |
| Informe o alvo da coleta. | `src/components/lux/monitoring/InstagramEnqueuePanel.tsx` |
| E preciso estar identificado para reenfileirar a execucao. | `src/components/lux/monitoring/JobDetailsSheet.tsx` |
| Falha ao reiniciar etapa. | `src/components/lux/monitoring/JobDetailsSheet.tsx` |
| Falha ao salvar: ${e instanceof Error ? e.message :  | `src/components/lux/monitoring/OrgRateLimitsView.tsx` |
|          className= | `src/components/lux/monitoring/PainelComEstado.tsx` |
| Não foi possível salvar os limiares | `src/components/lux/monitoring/ReaperAlertSettingsCard.tsx` |
| Falha ao aplicar | `src/components/lux/monitoring/RetryPolicyAdvisoriesPanel.tsx` |
| Falha ao dispensar | `src/components/lux/monitoring/RetryPolicyAdvisoriesPanel.tsx` |
| Falha ao reverter | `src/components/lux/monitoring/RetryPolicyAdvisoriesPanel.tsx` |
| Falha ao salvar: ${e.message} | `src/components/lux/monitoring/SlaAlertSettingsCard.tsx` |
| Falha ao exportar | `src/components/lux/monitoring/SlaHistoryCard.tsx` |
| Não foi possível aplicar o SLA | `src/components/lux/monitoring/SlaHistoryCard.tsx` |
| Não foi possível alterar o auto-ajuste | `src/components/lux/monitoring/SlaRecommendationsCard.tsx` |
| Não foi possível aplicar o SLA | `src/components/lux/monitoring/SlaRecommendationsCard.tsx` |
| Nada para exportar no período selecionado. | `src/components/lux/monitoring/SourceComparisonReport.tsx` |
| ; import {   Table,   TableBody,   TableCell,   TableHead,   TableHeader,   TableRow, } from  | `src/components/lux/monitoring/SystemRecoveryPanel.tsx` |
| Acesso restrito a administradores. | `src/components/lux/monitoring/SystemRecoveryPanel.tsx` |
| Sessão expirada — entre novamente. | `src/components/lux/monitoring/SystemRecoveryPanel.tsx` |
| Falha na checagem | `src/components/lux/monitoring/VaultCookiesPanel.tsx` |
|  className= | `src/components/lux/monitoring/WebScrapeExtractPanel.tsx` |
| Falha ao copiar | `src/components/lux/organizations/MembershipAuditDetailSheet.tsx` |
| Erro ao adicionar | `src/components/lux/organizations/TeamsSection.tsx` |
| Erro ao excluir | `src/components/lux/organizations/TeamsSection.tsx` |
| Erro ao remover | `src/components/lux/organizations/TeamsSection.tsx` |
| Erro ao renomear | `src/components/lux/organizations/TeamsSection.tsx` |
| Não foi possível criar | `src/components/lux/organizations/TeamsSection.tsx` |
| Erro ao transferir | `src/components/lux/organizations/TransferRecordsDialog.tsx` |
|  className= | `src/components/lux/permissions/SoAdminDaPlataforma.tsx` |
| Falha ao avaliar | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| Falha ao salvar | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| Sem organização ativa | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| ; import { Button } from  | `src/components/lux/settings/AuditLogExportPanel.tsx` |
| Arquivo muito grande | `src/components/lux/settings/AvatarUploader.tsx` |
| Formato não suportado | `src/components/lux/settings/AvatarUploader.tsx` |
| Não foi possível enviar o avatar | `src/components/lux/settings/AvatarUploader.tsx` |
| Não foi possível remover | `src/components/lux/settings/AvatarUploader.tsx` |
| ${rotulo} nao pode ser vazio | `src/components/lux/settings/CrmPanel.tsx` |
| Digite o novo valor para rotacionar | `src/components/lux/settings/CrmPanel.tsx` |
| Erro de sincronizacao: ${err.message} | `src/components/lux/settings/CrmPanel.tsx` |
| Erro: ${err.message} | `src/components/lux/settings/CrmPanel.tsx` |
| Falha ao trazer do ${nome}: ${falhaNaVolta} | `src/components/lux/settings/CrmPanel.tsx` |
| Nao autenticado | `src/components/lux/settings/CrmPanel.tsx` |
| Org nao selecionada | `src/components/lux/settings/CrmPanel.tsx` |
| Erro no MFA | `src/components/lux/settings/MFASetup.tsx` |
| Não foi possível alterar a exigência: ${erro.message} | `src/components/lux/settings/OrgMfaPolicyPanel.tsx` |
| Não foi possível limpar | `src/components/lux/settings/RestosDeEmpresaApagadaCard.tsx` |
| Erro: ${err.message} | `src/components/lux/settings/ScimPanel.tsx` |
| Org nao selecionada | `src/components/lux/settings/ScimPanel.tsx` |
| >         <AlertTriangle className= | `src/components/lux/stakeholders/ContactHistory.tsx` |
| Erro ao salvar stakeholder | `src/components/lux/stakeholders/StakeholderEditDialog.tsx` |
| Escolha a empresa do contato | `src/components/lux/stakeholders/StakeholderEditDialog.tsx` |
| O nome é obrigatório | `src/components/lux/stakeholders/StakeholderEditDialog.tsx` |
|  className={cn(alertVariants({ variant }), className)} {...props} /> )); Alert.displayName =  | `src/components/ui/alert.tsx` |
| useConfirm must be used within <ConfirmProvider> | `src/hooks/confirm-context.ts` |
| Falha ao cancelar o pedido | `src/hooks/useAccountDeletion.ts` |
| Falha ao registrar o pedido | `src/hooks/useAccountDeletion.ts` |
| Falha ao encerrar sessão | `src/hooks/useActiveSessions.ts` |
| Falha ao encerrar sessões | `src/hooks/useActiveSessions.ts` |
| Sessão não encontrada ou já encerrada | `src/hooks/useActiveSessions.ts` |
| Erro ao criar chave | `src/hooks/useApiKeys.ts` |
| Não foi possível excluir a chave | `src/hooks/useApiKeys.ts` |
| Não foi possível revogar a chave | `src/hooks/useApiKeys.ts` |
| Export truncado em ${MAX_EXPORT_ROWS} linhas — refine o período. | `src/hooks/useAuditLogExport.ts` |
| Falha na exportação | `src/hooks/useAuditLogExport.ts` |
| Organização não selecionada | `src/hooks/useAuditLogExport.ts` |
| Organização não selecionada | `src/hooks/useAuditTrail.ts` |
| Nao foi possivel alterar o link | `src/hooks/useBiEmbedTokens.ts` |
| Nao foi possivel criar o link | `src/hooks/useBiEmbedTokens.ts` |
| Nao foi possivel excluir o link | `src/hooks/useBiEmbedTokens.ts` |
| Nenhuma organização ativa. | `src/hooks/useCnpjAutoEnrichSetting.ts` |
| Empresa nao selecionada | `src/hooks/useCompanyFirmographics.ts` |
| A nota precisa estar entre 1 e 5 estrelas. | `src/hooks/useCompanyReviews.ts` |
| Empresa não selecionada. | `src/hooks/useCompanyReviews.ts` |
| A empresa nao tem perfil do Instagram cadastrado. | `src/hooks/useCompanySocialSignals.ts` |
| Não foi possível salvar o layout no servidor | `src/hooks/useDashboardLayout.ts` |
| Erro ao atualizar estágio | `src/hooks/useDeals.ts` |
| Erro ao criar estágio | `src/hooks/useDeals.ts` |
| No deal selected | `src/hooks/useDeals.ts` |
| Não foi possível adiar o lembrete | `src/hooks/useDeals.ts` |
| Não foi possível adicionar a atividade | `src/hooks/useDeals.ts` |
| Não foi possível atualizar a tarefa | `src/hooks/useDeals.ts` |
| Não foi possível criar a tarefa | `src/hooks/useDeals.ts` |
| Não foi possível criar as etapas padrão do funil | `src/hooks/useDeals.ts` |
| Não foi possível desfazer | `src/hooks/useDeals.ts` |
| Não foi possível remover | `src/hooks/useDeals.ts` |
| Não foi possível remover a tarefa | `src/hooks/useDeals.ts` |
| … +235 linhas — lista completa em `context.json` | |

## J. Controle de acesso no código (checagens de perfil/permissão)

| Valor comparado | Arquivo |
|---|---|
| `agent` | `src/components/lux/AIAgentView.tsx` |
| `user` | `src/components/lux/AIAgentView.tsx` |
| `admin` | `src/components/lux/OrganizationsView.tsx` |
| `newRole` | `src/components/lux/OrganizationsView.tsx` |
| `admin` | `src/components/lux/company-detail/tabs/ConsentTab.tsx` |
| `manager` | `src/components/lux/company-detail/tabs/ConsentTab.tsx` |
| `granted` | `src/components/lux/lusha/notificacoes/preferenciasDeNotificacao.ts` |
| `admin` | `src/components/lux/monitoring/ApiLatencyAlertSettingsCard.tsx` |
| `admin` | `src/components/lux/monitoring/CircuitBreakerAlertSettingsCard.tsx` |
| `admin` | `src/components/lux/monitoring/DlqAlertSettingsCard.tsx` |
| `null` | `src/hooks/useCompanySocialSignals.ts` |
| `admin` | `src/hooks/usePermissions.ts` |
| `manager` | `src/hooks/usePermissions.ts` |
| `input` | `src/hooks/useRolePermissions.ts` |
| `true` | `src/lib/mfa-policy.ts` |
| `denied` | `src/lib/push-notifications.ts` |
| `granted` | `src/lib/push-notifications.ts` |
| `admin` | `supabase/functions/hubspot-sync/index.ts` |
| `admin` | `supabase/functions/pipedrive-sync/index.ts` |
| `admin` | `supabase/functions/qa-ingest-run/index.ts` |
| `admin` | `supabase/functions/salesforce-sync/index.ts` |
| `true` | `supabase/functions/system-recovery-status/index.ts` |
| `admin` | `supabase/migrations/20260721204338_c3449eb5-c14f-4f87-a0ef-49debf3d12bf.sql` |
| `admin` | `supabase/migrations/20261126000000_audit_logs_escopo_organizacao.sql` |
| `admin` | `supabase/migrations/20261130010000_soft_delete_somente_admin.sql` |
| `admin` | `supabase/migrations/20261130030000_retry_advisory_has_org_role_e_dismiss.sql` |
| `admin` | `supabase/migrations/20261130040000_places_api_new_flag_rpc.sql` |
| `admin` | `supabase/migrations/20261202085000_mfa_obrigatorio_administradores.sql` |
| `admin` | `supabase/migrations/20261206120000_guard_centralizado_aplicado.sql` |
| `admin` | `supabase/migrations/20261212050000_guard_service_or_admin_efetivo.sql` |
| `admin` | `supabase/migrations/20261217020000_papeis_globais_e_novidades_a112.sql` |
| `admin` | `supabase/migrations/20261217210000_matriz_de_permissoes_valendo_no_banco_a008.sql` |
| `admin` | `supabase/migrations/20261217230500_visitante_sem_leitura_em_public_a016.sql` |
| `admin` | `supabase/migrations/20261217230600_vinculo_desprovisionado_nao_conta_a015.sql` |
| `admin` | `supabase/migrations/20261217230700_funcao_privilegiada_revalida_organizacao_a011.sql` |
| `admin` | `supabase/migrations/20261227134005_funcoes_de_plataforma_so_para_admin_da_plataforma_e010.sql` |
| `admin` | `supabase/volta/20261227140011_resgate_4_prs_867_868_869_898.volta.sql` |

## K. Testes como especificação (4417 testes em 542 arquivos — nomes completos em `context.json`)

| Arquivo | Testes | Exemplos do que o sistema DEVE fazer |
|---|---|---|
| `supabase/functions/_shared/__tests__/lusha-client.test.ts` | 80 | normalizeLushaCookie · JWT cru ganha o nome  · cookie string já nomeado passa intacto · string completa do DevTools passa intacta … |
| `src/hooks/__tests__/useRateLimit.logic.test.ts` | 78 | BUG REGRESSION — else if (locked) vs else if (!locked) · BUG: UI permanece LOCKED após expiração (demonstração do bug original) · FIX: UI desbloqueada automaticamente após expiração · FIX: isLocked() e UI em sincronia após unlock … |
| `supabase/functions/_shared/__tests__/workflow-steps.test.ts` | 53 | passosDeAcao · ignora entradas invalidas e nao-array · traz os passos na ordem declarada · resolverTemplate … |
| `supabase/functions/_shared/__tests__/contrato.test.ts` | 47 | caminhoDoCampo · valorNoCaminho · acha chave presente mesmo com valor falso · distingue ausente de presente-com-undefined … |
| `scripts/maintenance/maintenance.unit.mjs` | 44 | CLI e config desconhecidas falham fechadas · tsconfig vazio impede doctor saudável · trava atômica impede segundo executor · timeout mata grupo de subprocessos e distingue resultado … |
| `e2e/navigation.spec.ts` | 40 | Login Page · renders login form with all elements · formulario de login continua direto, sem aba de cadastro · shows demo mode button … |
| `src/lib/dlq/__tests__/aggregations.test.ts` | 39 | filterByPeriod · retorna tudo quando period é null · filtra por janela de 24h · filtra por janela de 7 dias … |
| `scripts/ci/lint-ratchet.unit.mjs` | 36 | ignora artefatos gerados de coverage no comando do ESLint · baseline e deterministico e aceita o mesmo relatorio · bloqueia troca de uma ocorrencia antiga por outra com a mesma contagem · bloqueia codigo diferente no mesmo local com a mesma regra e mensagem … |
| `scripts/automation.unit.mjs` | 33 | fixture · doctor static le workflow com fim de linha CRLF sem falso positivo · doctor static verifica alias, arquivos, eventos e run real sem ativar Git · doctor bloqueia script novo órfão e legado catch-all ou sem justificativa … |
| `supabase/functions/_shared/__tests__/conversation-intel-core.test.ts` | 33 | validacao de audio · aceita wav e calcula os bytes reais · reconhece mp3 com parametro de codec no mime · recusa formato desconhecido listando os aceitos … |
| `supabase/functions/_shared/__tests__/scim-core.test.ts` | 32 | normalizeScimPath strips gateway prefix · normalizeScimPath strips bare /scim mount · normalizeScimPath keeps /v2 paths and normalizes leading slash · parseUserNameFilter extracts quoted value … |
| `supabase/functions/_shared/__tests__/ssrf-guard.test.ts` | 32 | isPrivateOrReservedIPv4 · bloqueia ${nome} (${ip}) · permite ${nome} (${ip}) · isPrivateOrReservedIPv6 … |
| `src/lib/__tests__/contactTimeline.test.ts` | 29 | E100 — timeline do contato · ordena da mais recente para a mais antiga · mostra envio, abertura e resposta como fatos distintos · não duplica o fato quando o destinatário e o evento têm a mesma informação … |
| `supabase/functions/_shared/__tests__/contrato-versao.test.ts` | 26 | versaoPedida · lê do cabeçalho, com maiúsculas e espaço · lê do parâmetro contract_version e do atalho v · cabeçalho vence o parâmetro … |
| `supabase/functions/_shared/__tests__/email-writer.test.ts` | 25 | lerTextoPersonalizado · aceita JSON puro · remove cerca de markdown · devolve null quando nao e JSON … |
| `scripts/graphify-local.unit.mjs` | 24 | mark é leve, aceita flags intercaladas e não importa runtime nem gera grafo · ensure gera em staging, valida e status usa fonte/config/versão/HEAD · query/path/explain sempre verificam freshness e usam CLI local · mark com hash igual não desperdiça nova extração … |
| `supabase/functions/_shared/__tests__/lead-identity.test.ts` | 24 | normalizePersonName · remove acento, caixa e espaço extra · remove título de tratamento e sufixo geracional · remove pronomes/siglas entre parênteses e e-mail colado … |
| `src/components/lux/__tests__/CompanyTableRow.test.tsx` | 23 | HighlightText · highlights matching text · returns plain text when no match · returns plain text for short queries … |
| `supabase/functions/_shared/__tests__/dado-pessoal.test.ts` | 23 | mascararEmail · mascara o caso do checklist · mantem o TLD composto · mascara mais de um e-mail na mesma mensagem … |
| `supabase/functions/news-signals-collect/__tests__/news-signals.test.ts` | 23 | montarConsultas · cria uma consulta por tipo e ignora nome vazio · urlFeedGoogleNews · codifica a consulta e fixa pt-BR/BR … |
| `src/lib/__tests__/bi-embed.test.ts` | 22 | lerParametrosBI · le o token e cai no relatorio padrao sem  · aceita relatorio conhecido · ignora relatorio desconhecido em vez de quebrar … |
| `src/hooks/__tests__/useInstagramResults.test.ts` | 21 | flattenInstagramResult · achata o contato que vive dentro do JSONB normalized · aceita normalized serializado como texto JSON · não inventa dado quando normalized vem nulo ou inválido … |
| `src/lib/__tests__/sanitize.test.ts` | 21 | escapeHtml · escapes & < > \ · leaves safe strings unchanged · handles empty string … |
| `supabase/functions/_shared/__tests__/phone-br.test.ts` | 21 | normalizePhoneBR · normaliza celular BR 11 dígitos · normaliza fixo BR 10 dígitos · aceita já com +55 … |
| `supabase/functions/_shared/__tests__/web-scrape.test.ts` | 21 | robots.txt parser · permite quando não há regras · aplica Disallow para User-agent: * · prefere grupo específico do UA sobre wildcard … |
| `src/components/lux/__tests__/StatsGrid.test.tsx` | 20 | StatsGrid — P1 Visual Differentiation · renders all 5 KPI cards · shows loading skeletons when data is loading · displays unique color themes per card via CARD_STYLES … |
| `src/lib/__tests__/attribution.test.ts` | 20 | calcularAtribuicao · primeiro toque credita a campanha mais antiga antes do fechamento · ultimo toque credita a campanha mais recente antes do fechamento · toque posterior ao fechamento nao conta … |
| `src/lib/__tests__/mfa-policy.test.ts` | 20 | parseAdminMfaPolicy · lê a resposta da RPC · trata resposta ausente ou inválida como política desligada · não aceita valor que não seja booleano true … |
| `supabase/functions/_shared/__tests__/omkar-gmaps-config.test.ts` | 20 | normalizeLang · reduz a tag regional ao código base · cai no fallback quando inválido · mapToOmkarTaskInput … |
| `supabase/functions/_shared/domain/ipc/__tests__/normalizarCriterios.test.ts` | 20 | normalizarCriterios · traduz a lista da tela para sectors/locations · mantem o objeto legado como veio · devolve undefined quando nao ha configuracao … |
| `supabase/functions/_shared/domain/ipc/__tests__/ponderacao.test.ts` | 20 | etapa 095 — uma formula para os dois caminhos · da a mesma nota para a empresa vinda do motor de fluxos e da raspagem · organizacao sem perfil configurado mantem a linha de base de 50 · nao da ponto de consolacao para empresa fora do perfil … |
| `supabase/functions/_shared/__tests__/forma-resposta.test.ts` | 19 | resumoSeguro — só tipo e chaves, nunca valores · não expõe valores do fornecedor · descreve lista, nulo e primitivo · corta a lista de chaves longa … |
| `src/components/lux/__tests__/CompanyDetailModal.actions.test.tsx` | 18 | CompanyDetailModal — identidade da empresa (E054 / I05-I15) · mostra as iniciais da empresa no lugar do logo externo · empresa sem nome cai no icone padrao, sem quebrar · CompanyDetailModal — empresa sem CNPJ (E101) … |
| `src/components/lux/__tests__/CompanyFilters.test.tsx` | 18 | CompanyFilters — P0 Mobile Collapsible · renders filter title with icon · renders all facet groups on desktop · computes sector facets correctly … |
| `src/components/lux/lusha/__tests__/historyUtils.test.ts` | 18 | filterHistory · busca por domínio e por linkedin (case-insensitive) · filtra por status · aplica janela de datas inclusiva … |
| `src/integrations/supabase/__tests__/withOrg.maliciousFilters.test.ts` | 18 | db (withOrg) — malicious payloads & filter bypass attempts · UPDATE — tentativas de mover registro para outra org · bloqueia update com organization_id divergente no payload (singular) · bloqueia update com organization_id divergente em array (bulk) … |
| `supabase/functions/_shared/__tests__/apollo-cache.test.ts` | 18 | buildApolloCacheKey · é estável independente da ordem dos filtros · normaliza caixa do domínio e dos filtros · remove duplicatas dos filtros … |
| `supabase/functions/hubspot-sync/__tests__/contatos-e-pull.test.ts` | 18 | mapeamento de contato · quebra o nome completo em firstname/lastname · normaliza o e-mail e mantem os campos que o HubSpot usa · nao envia propriedade vazia (o HubSpot apagaria o dado la) … |
| `scripts/ai-context/gerar.unit.mjs` | 17 | gera todos os arquivos e sem erros de seção · rotas: aninhamento, index, lazy, proteção herdada e fecho transitivo · rotas HTTP de backend (express) e Python (FastAPI) · menu: resolve destino, grupo, papéis e aponta item sem destino … |
| `supabase/functions/_shared/__tests__/apollo-fallback.test.ts` | 17 | normalizeDomain · normaliza URLs completas · extrai domínio de e-mail corporativo · rejeita valores inválidos e provedores gratuitos … |
| `supabase/functions/_shared/__tests__/contrato-compat.test.ts` | 17 | respostaDeValidacaoCompat · v1 responde o status e o corpo antigos, byte a byte · v1 anuncia a descontinuação e carrega a correlação · v2 responde o formato único, sem cabeçalho de descontinuação … |
| `supabase/functions/_shared/__tests__/lusha-credit-log.test.ts` | 17 | toCreditCount · trata ausência de valor como zero · aceita número em texto como a API devolve · descarta negativo, NaN e texto não numérico … |
| `supabase/functions/send-scheduled-reports/__tests__/agenda.test.ts` | 17 | periodStart · semanal comeca na segunda-feira · mensal comeca no dia 1 e diario no dia corrente · relatorio diario … |
| `src/components/lux/__tests__/SidebarFooter.test.tsx` | 16 | Sidebar — P1 Dynamic Footer · renders all nav items when expanded · renders system status section when expanded · hides system status when collapsed … |
| `src/integrations/supabase/__tests__/withOrg.batch.test.ts` | 16 | db (withOrg) — batch operations atomic rejection · INSERT em lote · falha o lote inteiro quando a última linha é de outra org · falha o lote inteiro quando a primeira linha é de outra org … |
| `src/lib/schemas/__tests__/validation.test.ts` | 16 | validateScrapeJob · accepts valid input · rejects empty name · rejects empty keywords … |
| `src/lib/workflows/__tests__/eventos.test.ts` | 16 | gatilhosDoWorkflow · devolve vazio quando o config não tem triggers · ignora evento desconhecido e normaliza filtro para texto · mantém a ordem configurada … |
| `supabase/functions/_shared/__tests__/descadastro.test.ts` | 16 | unsubscribeUrl · monta link assinado com o destinatario e a data · assinatura vale para o link emitido · verifyUnsubscribe … |
| `supabase/functions/_shared/__tests__/email-permutator.test.ts` | 16 | normalizarDominio · aceita as formas em que o dominio aparece na pratica · recusa o que nao e dominio valido · separarNome … |
| `supabase/functions/_shared/__tests__/erro-resposta.test.ts` | 16 | respostaDeErro — formato único (etapa 179) · devolve sempre error + code + correlation_id · preserva os cabeçalhos de CORS que a função passou · repete a correlação no cabeçalho, para rastrear sem ler o corpo … |
| `supabase/functions/_shared/__tests__/smtp-check.test.ts` | 16 | smtp-check: parser de resposta · le o codigo dos tres primeiros digitos · resposta ilegivel vira 0, nao NaN nem crash · distingue continuacao de resposta final … |
| `supabase/functions/_shared/domain/ipc/__tests__/scoring.test.ts` | 16 | calculateIPCScore · returns baseline 50 with no criteria and no enrichment signals · matches sector case-insensitively (substring) · matches sector as a substring, not just exact … |
| `e2e/lusha-flows.spec.ts` | 15 | Lusha Intelligence — fluxos ampliados (R33) · A · Busca · 1) clicar em Buscar mostra o resultado da empresa · 2) resposta lenta (2s) resolve sem erro … |
| `src/components/lux/lusha/SessionsPanel.test.tsx` | 15 | SessionsPanel (R36 server-side) · estado vazio original quando o backend retorna zero sem filtros · renderiza uma linha por sessão retornada pelo servidor · mostra badge  … |
| `src/components/lux/monitoring/__tests__/PaineisErroCarregamento.test.tsx` | 15 | painéis de monitoramento: erro não se confunde com vazio · tendência de SLA mostra erro e não a mensagem de vazio · tendência de SLA: nova tentativa dispara outra leitura · resiliência multi-fila mostra erro e não  … |
| `src/hooks/__tests__/useReaperAlertSettings.test.ts` | 15 | validarAjustesReaper · aceita os valores padrão e valores no limite das faixas · recusa execuções consecutivas fora de 1–20 · recusa tarefas mortas negativas e aceita zero … |
| `src/lib/xlsx.test.ts` | 15 | gerador de xlsx · calcula CRC-32 do vetor de teste conhecido · produz um ZIP valido com assinaturas de inicio e fim · registra todas as abas no workbook … |
| `src/lib/__tests__/audio-ligacao.test.ts` | 15 | validacao do arquivo de audio · aceita mime conhecido · deduz o mime pela extensao quando o sistema nao informa · recusa formato desconhecido … |
| `src/lib/lusha/__tests__/departmentMap.test.ts` | 15 | departmentMap — fonte de verdade compartilhada · congela DEPT_MAP e sugestões (imutabilidade) · mantém pelo menos 12 sugestões PT sem duplicatas · mapeia todas as sugestões PT canônicas para um enum EN válido … |
| `supabase/functions/_shared/__tests__/company-validation.test.ts` | 15 | normalizeCnpj · remove pontuacao · tolera valor nulo vindo de payload JSON · isValidCnpj … |
| `supabase/functions/_shared/__tests__/cron-auth.test.ts` | 15 | timingSafeEqual · compara conteudo, nao referencia · rejeita tamanhos diferentes · requestToken … |
| `supabase/functions/_shared/__tests__/org-credit-budget.test.ts` | 15 | parseOrgCreditBudgetDecision · lê a linha devolvida pela RPC (array de uma linha) · aceita o objeto solto · recusa (fail-closed) quando a resposta não é uma decisão … |
| `supabase/functions/_shared/__tests__/registrar-erro-da-edge.test.ts` | 15 | mensagemDoErro · mascara e-mail, CPF e token da mensagem · põe o codigo do contrato na frente e trunca · objeto sem mensagem vira JSON, nunca vazio … |
| `supabase/functions/_shared/__tests__/site-email.test.ts` | 15 | extrairEmails · descarta arquivo, dominio de lixo e caixa que nao responde · escolherEmail · prefere o dominio do site e depois o prefixo comercial … |
| `supabase/functions/_shared/__tests__/tracking-signature.test.ts` | 15 | tracking-signature · round-trips a click URL · round-trips an open pixel (null url) · rejects a tampered url … |
| `e2e/companies-crud.spec.ts` | 14 | Companies — List & Filters (Demo) · loads company list with header controls · real-time search filters list · filters panel exposes sector and IPC score facets … |
| `src/components/lux/__tests__/CompaniesView.filtrosServidor.test.ts` | 14 | aplicaFiltrosServidor · sem filtro nenhum, nao adiciona nada a consulta · busca cobre nome, setor, localizacao e e-mail · escapa virgula e aspas no termo buscado … |
| `src/components/lux/__tests__/WorkflowCard.test.tsx` | 14 | WorkflowCard · renders workflow name and description · renders status badge · calls onToggleExpand when clicked … |
| `src/components/lux/layout/__tests__/Sidebar.test.tsx` | 14 | Sidebar · renders all nav items when expanded · hides labels when collapsed · calls onNavigate when a nav item is clicked … |
| `src/lib/social-signals.test.ts` | 14 | extrairHandleInstagram · aceita as formas que aparecem no banco · recusa link que nao aponta para perfil · classificarSentimento … |
| `src/lib/sourceQualityReport.test.ts` | 14 | totalsForSource · soma linhas e recalcula taxas sobre os totais · retorna taxas nulas sem amostra · ignora linhas de outra fonte … |
| `src/lib/__tests__/companyTimeline.test.ts` | 14 | montarTimeline · traduz os eventos de campanha e separa engajamento de envio · separa os trechos do detalhe com ponto médio · ordena da mais recente para a mais antiga misturando fontes … |
| `src/lib/__tests__/orgErrorHandler.test.ts` | 14 | handleOrgError → toast · dispara toast específico para INSERT sem org · dispara toast específico para UPDATE sem org · dispara toast específico para DELETE sem org … |
| `supabase/functions/_shared/__tests__/audit-stream-format.test.ts` | 14 | formatarEventos · devolve string vazia sem eventos · ndjson produz uma linha JSON por evento · json produz array valido … |
| `supabase/functions/extension-ingest/__tests__/normalize.test.ts` | 14 | canonizarLinkedinUrl · descarta query string, idioma e barra final · mantem URL fora do padrao apenas sem sujeira · normalizarPerfil … |
| `src/components/lux/__tests__/StakeholderCard.test.tsx` | 13 | StakeholderCard utilities · getInitials returns first+last initials · getInitials devolve vazio para nome ausente · getSeniority returns correct config … |
| `src/hooks/__tests__/useKeyboardShortcuts.test.ts` | 13 | useKeyboardShortcuts — layout do teclado · Alt+1 navega no Windows/Linux, onde e.key é o próprio dígito · Alt+1 navega no macOS, onde Option+1 chega como e.key  · Alt+9 abre o Mapa de Empresas, como promete o doc de funcionalidades … |
| `src/hooks/__tests__/useLushaCreditUsage.test.ts` | 13 | monthStartIso · devolve o primeiro dia do mês em UTC · não recua de mês no último instante do mês · summarizeLushaCreditUsage … |
| `src/hooks/__tests__/useRealtimeScrapeJobs.test.ts` | 13 | useRealtimeScrapeJobs · uses private channel name scoped to org id · applies organization_id filter for UPDATE events only · does not subscribe when user is null … |
| `src/lib/__tests__/campaigns.test.ts` | 13 | checkCampaignTransition (etapa 108) · campanha concluida nao volta a ativa · campanha concluida nao vai para pausada nem rascunho · rascunho vira ativa e pausada volta a ativa … |
| `src/lib/__tests__/dsar.test.ts` | 13 | diasDeAtraso (etapa 142) · pedido vencido ha 15 dias mostra 15 · vencido no mesmo dia conta 1 dia quando ja passou do horario · prazo no futuro nao vira atraso negativo … |
| `src/lib/__tests__/tracingBrowser.test.ts` | 13 | mesmaOrigem · aceita subcaminho da origem e ignora barra final · recusa domínio parecido que não é a origem · recusa string vazia … |
| `supabase/functions/_shared/__tests__/api-rate-limit.test.ts` | 13 | parseRateLimitDecision · aprova quando a RPC devolve allowed=true · bloqueia quando a RPC devolve allowed=false · marca indisponivel (e nao  … |
| `supabase/functions/_shared/__tests__/enrichment-waterfall.test.ts` | 13 | precoPorChamada · usa o preco exato da capacidade quando existe · cai no preco  · sem preco cadastrado, custo e zero (nao inventa valor) … |
| `supabase/functions/_shared/__tests__/leadcontact-client.test.ts` | 13 | assertLeadContactOk · deixa passar resposta sem code · deixa passar code 0 · deixa passar code 200 … |
| `supabase/functions/_shared/__tests__/workflow-phases.test.ts` | 13 | declaredPhases · devolve vazio para steps ausente, nulo ou nao-array · ignora entradas sem phase ou com phase nao-string · coleta as fases declaradas … |
| `src/hooks/__tests__/useAuditTrail.test.ts` | 12 | fetchAuditTrail · lê pelo leitor mascarado com a organização ativa · pagina via _limit/_offset a partir de page/pageSize (1-indexada) · envia o período como timestamps ISO inclusivos … |
| `src/hooks/__tests__/useRealtimeCompanies.test.ts` | 12 | useRealtimeCompanies · uses private channel name scoped to org id · declara o canal como privado de verdade (config.private) · applies organization_id filter in subscription config … |
| `src/lib/__tests__/exportCSV.test.ts` | 12 | sanitizeCell · prefixes formula injection with a quote · does not corrupt legitimate negative numbers · still blocks a non-numeric string that merely starts with - … |
| `src/lib/__tests__/mensagensDeErro.test.ts` | 12 | tradução de erro técnico · traduz as recusas mais comuns do banco · recusa de segundo fator usa o mesmo aviso do portão de cadastro · traduz falta de permissão sem citar tabela nem política … |
| `supabase/functions/workflow-engine/__tests__/agenda.test.ts` | 12 | janela do workflow · sem schedule_minutes no config usa 6 horas · schedule_minutes 0 e manual · respeita o valor configurado e descarta valores invalidos … |
| `e2e/rls-guarantees.spec.ts` | 11 | RLS — leitura anônima bloqueada em tabelas multi-tenant · anon não lê linhas de  · RLS — leitura anônima bloqueada em tabelas isentas sensíveis · anon não lê linhas de  … |
| `src/components/lux/__tests__/MapFilters.test.tsx` | 11 | MapFilters · renders search input and filter count · displays IPC score label with current value · calls onSearchChange when typing … |
| `src/hooks/__tests__/useOrgCreditBudget.test.ts` | 11 | parseOrgCreditBudget · lê a linha da RPC (array de uma linha) · organização sem teto: consumo continua visível, teto não · resposta vazia ou inválida vira  … |
| `src/lib/__tests__/contentRecommendation.test.ts` | 11 | faixaDaEtapa · usa o estado terminal da etapa antes da probabilidade · fatia o funil aberto pela probabilidade · trata probabilidade ausente como abertura … |
| `src/lib/__tests__/edgeFunctionError.test.ts` | 11 | motivoDaFalhaDaEdge · lê o motivo do corpo da resposta · não consome o corpo original (usa clone) · devolve null quando o corpo não é JSON … |
| `src/lib/__tests__/geo.test.ts` | 11 | distanciaKm · é zero para o mesmo ponto · acerta São Paulo ↔ Rio de Janeiro (~357 km) · acerta São Paulo ↔ Brasília (~870 km) … |
| `src/lib/__tests__/money.test.ts` | 11 | money — totais por moeda (etapa 120) · agrupa os valores por moeda em vez de somar tudo num número só · trata moeda ausente ou em branco como BRL e valor inválido como zero · formata cada total com o símbolo da própria moeda … |
| `supabase/functions/_shared/__tests__/contrato-em-todo-endpoint.test.ts` | 11 | catraca de validação de contrato · o repositório ainda tem endpoints lendo corpo (sanidade da varredura) · todo endpoint que lê corpo valida pela camada ou está na lista de pendentes · a lista de pendentes não cita endpoint já resolvido … |
| `supabase/functions/_shared/__tests__/cors.test.ts` | 11 | corsPara: origem por requisicao · devolve a origem exata quando ela e legitima · cai para a origem canonica quando a origem e estranha · nunca devolve curinga … |
| `supabase/functions/_shared/__tests__/crm-sync.test.ts` | 11 | salesforce: corpoDaConta manda o site como veio e os números arredondados · salesforce: campo opcional vazio não vira null no corpo · salesforce: acha por site OU nome e manda o Bearer · salesforce: apóstrofo no nome não quebra o SOQL (injeção) … |
| `supabase/functions/_shared/__tests__/discover.test.ts` | 11 | descobrirPaginas · acha as paginas por grupo · nao sai do dominio da empresa · trata www como o mesmo site … |
| `supabase/functions/_shared/__tests__/org-function-rate-limit.test.ts` | 11 | checkFunctionRateLimit · libera (null) quando a RPC devolve allowed=true · recusa com 429 quando o teto foi atingido · usa escopo de usuario quando nao ha organizacao … |
| `supabase/functions/_shared/__tests__/scrape-job-machine.test.ts` | 11 | maquina de estados de scrape_jobs · caminho feliz: pending -> running -> completed · recusa pular a execucao · recusa ressuscitar job entregue … |
| `supabase/functions/campaign-dispatch/__tests__/envio.test.ts` | 11 | enviarEtapa — reserva antes do envio (A-132) · duas execucoes sobre a mesma reserva enviam uma vez so · a reserva e confirmada como  · enviarEtapa — provedor recusa e nova tentativa (Q03-061) … |
| `supabase/functions/lusha-reveal/__tests__/resposta-da-lusha.test.ts` | 11 | contrato da resposta da Lusha (V2 Person) · mapeia a resposta completa de um decisor · contato com erro entra na lista só com o motivo, sem derrubar os outros · erro só com código usa o código; erro vazio vira reveal_failed … |
| `supabase/functions/webhook-dispatcher/__tests__/decisao-pos-resposta.test.ts` | 11 | webhook-dispatcher: decisão depois da resposta · 200 encerra como entregue · %i desiste na primeira, sem abrir o disjuntor · 429 tenta de novo com o dobro da espera (5 min em vez de 1) … |
| `e2e/auth.spec.ts` | 10 | Auth — Login Page · renders login card with brand and core elements · nao oferece mais a aba Criar Conta e aponta o acesso pelo administrador · toggles password visibility … |
| `scripts/inventario/crons.unit.mjs` | 10 | le cron.schedule escrito em varias linhas (o falso negativo da auditoria) · ignora cron.schedule citado em comentario · resolve unschedule por variavel a partir do predicado jobname · resolve unschedule em laco com jobname in (...) … |
| `src/components/lux/__tests__/CampaignsView.test.tsx` | 10 | CampaignsView · renders heading · renders create button · anuncia qual visao esta ativa no alternador … |
| `src/components/lux/__tests__/ErroVersusVazioTelas.test.tsx` | 10 | telas de lista mostram falha em vez de vazio (A-096 / etapa 46) · lixeira: falha do banco aparece no lugar do spinner · lixeira: o aviso oferece tentar de novo · chaves de API: erro n?o deixa a tela como se n?o houvesse chave … |
| `src/components/lux/lusha/StatusBadge.test.tsx` | 10 | StatusBadge — contrato visual (R34) · renderiza status  · cobre exatamente as 9 chaves conhecidas do map · agrupa todos os estados error* sob label  … |
| `src/hooks/__tests__/useLushaNotifPrefs.test.ts` | 10 | useLushaNotifPrefs (E051) · grava na conta sem apagar as outras chaves e rele em outra montagem · migra o valor antigo do navegador uma unica vez · o que esta na conta vence o que sobrou no navegador … |
| `src/hooks/__tests__/useOracleV2.crm.test.tsx` | 10 | useCrmPull — conferência do funil próprio (E107/substituto do Bitrix) · chama a edge oracle-pull-crm com os contatos escolhidos · resume mudanças aplicadas sem alarmar · avisa quando o card sumiu do funil, sem apagar nada no app … |
| `src/hooks/__tests__/usePersistedFilters.test.ts` | 10 | usePersistedFilters · returns default state on first render · persists state updates to localStorage · restores state from localStorage … |
| `src/lib/__tests__/apiRateLimit.test.ts` | 10 | calcularConsumoDaChave · soma apenas as linhas da hora corrente · converte a contagem em percentual do limite, arredondado · limita o percentual a 100 quando a cota estoura … |
| `src/lib/__tests__/cohort.test.ts` | 10 | cohort · extrai o mes em UTC · conta diferenca em meses atravessando o ano · monta coortes contando empresas distintas e ignorando eventos fora da janela … |
| `src/lib/__tests__/csv-import.test.ts` | 10 | csv-import · lê arquivo do Excel com  · detecta %s · ignora separador entre aspas ao detectar … |
| `supabase/functions/_shared/__tests__/email-da-organizacao.test.ts` | 10 | contaDeEnvioDaOrganizacao (A-078) · busca a conta ativa da organizacao, nunca a do usuario · devolve null quando a organizacao nao conectou conta · montagem do MIME … |
| `supabase/functions/_shared/__tests__/llm-config.test.ts` | 10 | resolverConfigLlm · sem ambiente usa o gateway e o modelo da Lovable · permite modelo local (Ollama) por ambiente · AI_API_KEY tem precedencia sobre LOVABLE_API_KEY … |
| `supabase/functions/_shared/__tests__/tracking-links.test.ts` | 10 | tracking-links · abre pixel com parâmetros assinados que o track-open aceita · gera link de click assinado para a URL destino · aplica pixel e reescreve links no corpo, preservando o texto original … |
| `supabase/functions/email-oauth-callback/__tests__/nonce.test.ts` | 10 | email-oauth-connect: o nonce e guardado · grava o nonce com dono, provedor e escopo · nao inicia o fluxo quando o nonce nao pode ser guardado · o modo dry_run devolve antes de gastar nonce … |
| `supabase/functions/hubspot-sync/__tests__/negocios-sem-duplicar.test.ts` | 10 | sincronizacao de negocios · usa o id guardado em hubspot_id para atualizar em vez de criar · procura por dealname antes de criar quando ainda nao tem id · salva o id devolvido pelo HubSpot no negocio local … |
| `supabase/functions/public-api/__tests__/idempotencia.test.ts` | 10 | public-api: Idempotency-Key nas gravacoes · aceita o cabecalho no CORS (senao o navegador nem manda) · so olha o cabecalho em rota de gravacao · reserva a chave ANTES de gravar no recurso … |
| `src/components/lux/__tests__/MutationsErroAviso.test.tsx` | 9 | avisos de erro nas mutacoes (etapa 215) · avisa quando pausar o workflow falha, com o motivo do banco · avisa quando remover o workflow falha · avisos de erro nas mutacoes (etapa 216) … |
| `src/components/lux/lusha/DecisionMakersGrid.test.tsx` | 9 | DecisionMakersGrid · renderiza header do domínio + badge com total quando não há erro · renderiza badge de erro e não desenha a tabela quando r.error existe · renderiza linha por decisor com nome, cargo e link do LinkedIn … |
| `src/components/lux/lusha/types.test.ts` | 9 | types.ts (R34) — contratos · DeptGroup: label + items · LushaContact aceita nullables e recusa campos ausentes · LushaSession: arrays nullable e status nullable … |
| `src/components/lux/monitoring/__tests__/JobDetailsSheet.test.tsx` | 9 | JobDetailsSheet — exclusao da execucao (A-094) · pergunta antes e avisa que a execucao some em definitivo · cancelar nao apaga a execucao · confirmar apaga a execucao … |
| `src/components/lux/monitoring/__tests__/PainelComEstado.test.tsx` | 9 | PainelComEstado · mostra a falha com nova tentativa e esconde o conteudo · mostra o esqueleto enquanto carrega · mostra o vazio no lugar do conteudo … |
| `src/components/lux/monitoring/__tests__/WebScrapeExtractPanel.test.tsx` | 9 | lerSchema · aceita objeto e recusa JSON inválido ou vazio · WebScrapeExtractPanel · com a flag desligada explica o motivo e não oferece o botão … |
| `src/components/lux/onboarding/__tests__/ChecklistPrimeirosPassos.test.tsx` | 9 | ChecklistPrimeirosPassos · mostra o progresso e os passos pendentes · leva para a tela do passo ao clicar · some quando todos os passos estão concluídos … |
| `src/components/lux/permissions/__tests__/PermissionsMatrix.test.tsx` | 9 | matriz de permissoes travadas (A-008 / etapa 12) · %s aparece travada com explicacao · %s nao tem botao clicavel mesmo com a matriz editavel · uma entidade de negocio continua editavel … |
| `src/components/lux/settings/__tests__/AccountDeletionPanel.test.tsx` | 9 | AccountDeletionPanel · só libera o botão depois da frase exata de confirmação · confirmar no diálogo envia a frase em maiúsculas e o motivo · avisa, antes de confirmar, que nada é apagado agora e que depois é irreversível … |
| `src/hooks/__tests__/useDsar.test.ts` | 9 | useDsar · lista os pedidos e os alertas de prazo da organização ativa · registra o pedido do titular e avisa que o prazo de 30 dias começou · falha ao registrar mostra o erro do banco em vez de silenciar … |
| `src/integrations/supabase/__tests__/withOrg.bulkDelete.test.ts` | 9 | db (withOrg) — bulk DELETE scope guards · injeta organization_id ANTES de filtros adicionais (.in) · soft delete: em companies, DELETE vira UPDATE deleted_at mantendo escopo de org · soft delete cobre TODAS as tabelas da lixeira — nenhuma delas emite DELETE real … |
| `src/integrations/supabase/__tests__/withOrg.switching.test.ts` | 9 | withOrg — E2E switching de organização ativa · fluxo completo: opera em Org A, troca para Org B, e o filtro de leitura acompanha · bloqueia leitura cross-org: estando em Org A, cliente NÃO consegue forçar SELECT em Org B · bloqueia escrita cross-org após switch: tentar inserir com org antiga é interceptado … |
| `src/lib/helpContent.test.ts` | 9 | central de ajuda · todo artigo tem titulo, resumo, categoria valida e pelo menos um passo · nao publica o dominio morto lux-ai.com.br · termo vazio devolve todos os artigos … |
| `src/lib/__tests__/abaLaboratorio.test.ts` | 9 | Laborat?rio de engenharia (E093 / A-103) · admin da plataforma enxerga as 6 abas do laborat?rio · admin de organiza??o n?o ? admin da plataforma · papel ainda desconhecido n?o libera o laborat?rio … |
| `src/lib/__tests__/deal-stages.test.ts` | 9 | checkStageTransition · permite andar entre etapas abertas, inclusive voltando · permite fechar a partir de etapa aberta · recusa reabrir negocio ganho e explica o motivo … |
| `src/lib/__tests__/enrichFailureMessages.test.ts` | 9 | describeEnrichFailure · usa o status not_found antes de olhar o erro cru · aponta o CNPJ fora do padrão como causa acionável pelo usuário · separa limite do provedor de credencial recusada … |
| `src/lib/__tests__/validarEnv.test.ts` | 9 | variaveisAusentes · nao acusa nada quando as tres estao preenchidas · acusa cada uma das tres quando faltam · trata string vazia e so espacos como ausente … |
| `src/lib/dlq/__tests__/classify.test.ts` | 9 | classifyDlqReason · classifica rede · classifica rate limit · classifica auth … |
| `src/lib/resilience/simulator.test.ts` | 9 | simulator - backoff · cresce exponencialmente e respeita o cap · simulator - cenários · erro permanente (4xx) sempre vai para DLQ quando falha … |
| `src/pages/__tests__/SurveyResponse.test.tsx` | 9 | SurveyResponse — falha tecnica x token invalido · falha de rede nao vira link invalido e oferece nova tentativa · erro do banco nao imprime o texto cru na tela do cliente · nova tentativa recarrega e mostra a pesquisa quando o banco volta … |
| `supabase/functions/_shared/__tests__/dns-guard.test.ts` | 9 | isBlockedLookupDomain · permite %s · MX nulo (RFC 7505) · reconhece  … |
| `supabase/functions/_shared/__tests__/log-estruturado.test.ts` | 9 | log estruturado das edges · emite uma unica linha JSON com funcao, nivel, mensagem e horario · usa o console do nivel pedido · carimba o trace_id do traceparent do front … |
| `supabase/functions/_shared/__tests__/places-fallback.test.ts` | 9 | placeToRow maps Places API place to gosom-compatible row · placeToRow tolerates places with only required fields · fetchPlacesResults returns null when API key is absent · fetchPlacesResults returns null when every keyword call fails … |
| `supabase/functions/_shared/__tests__/qa-run-key.test.ts` | 9 | qa-run-key (etapa 166) · usa a chave pronta quando o CI manda run_key · monta a chave a partir do run_id do metadata · aceita run_id numerico … |
| `supabase/functions/_shared/__tests__/send-window.test.ts` | 9 | janela de envio (C6) · libera sempre quando a campanha nao tem janela configurada · bloqueia fora do horario comercial e reagenda para a abertura do proximo dia util · reagenda para a manha seguinte quando o expediente do dia ja fechou … |
| `supabase/functions/_shared/__tests__/webhook-backoff.test.ts` | 9 | webhookRetryDelayMs · segue exatamente 1min / 5min / 15min / 1h / 6h · nunca devolve undefined fora da faixa · e monotonicamente crescente … |
| `supabase/functions/calendar-sync/__tests__/decisao.test.ts` | 9 | sem mudanca dos dois lados nao empurra nem aceita · tarefa alterada vai para o provedor · evento alterado volta para a tarefa · os dois mudaram: vence o lado alterado por ultimo … |
| `supabase/functions/gmaps-proxy/__tests__/cancelado-nao-volta-e038.test.ts` | 9 | scrape-job-machine: cancelled so sai por RETRY · recusa voltar a trabalhar ou concluir · aceita o RETRY da tela · gmaps-proxy: sincronizacao respeita o cancelamento … |
| `supabase/functions/lusha-reveal/__tests__/corpo-validado.test.ts` | 9 | corpo do lusha-reveal · valida por esquema, pela camada de contrato · corpo que nao e JSON vira resposta de erro, e nao 500 · recusa antes de chamar a Lusha (nao gasta credito com corpo invalido) … |
| `supabase/functions/public-api/__tests__/erro-sem-detalhe-interno.test.ts` | 9 | public-api: erro de banco nao vaza para o cliente · nenhuma resposta devolve error.message no corpo · usa o helper que troca o detalhe por texto seguro · o corpo do cliente vem do formato unico de erro … |
| `scripts/inventario/producao-x-main.unit.mjs` | 8 | migrations iguais em número e nome -> sem problema · acusa os dois sentidos e o nome trocado · número repetido e nome fora do padrão não passam calados · leitura vazia nunca vira  … |
| `src/__tests__/cabecalhos-de-seguranca.test.ts` | 8 | cabeçalhos de segurança do site (A-012) · serve a política de conteúdo como cabeçalho HTTP · barra o site dentro de outro site · não libera script embutido nem os domínios da Lovable (morta) … |
| `src/components/lux/__tests__/CompanyTable.test.tsx` | 8 | CompanyTable — Virtualized list · renders Score IPC header · renders company names · applies correct score color classes … |
| `src/components/lux/__tests__/CrmPanel.test.tsx` | 8 | CrmPanel — contas do CRM sem correspondente (E086) · pede envio e volta, e mostra quantas contas ficaram de fora · sem conta de fora não mostra aviso; falha na volta não passa calada · leitura que falhou oferece nova tentativa em vez de  … |
| `src/components/lux/__tests__/DashboardView.test.tsx` | 8 | DashboardView — P1 Chart Legibility · renders Performance Semanal chart section · renders chart with strokeWidth 2.5 for better legibility · renders chart dots for data points … |
| `src/components/lux/__tests__/ErroVersusVazioDialogos.test.tsx` | 8 | A-096 — $nome · com a consulta rejeitada oferece nova tentativa e não afirma que está vazio · enquanto carrega não afirma que está vazio · com resposta vazia mostra o texto de vazio, sem erro … |
| `src/components/lux/__tests__/StakeholderEditDialog.test.tsx` | 8 | normalizarTags · tira espaços e o cerquilha inicial · descarta repetidas ignorando maiúscula e minúscula · descarta vazias … |
| `src/components/lux/__tests__/companyListFilters.cicloDeVida.test.ts` | 8 | filtro de ciclo de vida (item 29) · sem estagio marcado nao filtra · estagio especifico vira igualdade · marcar lead inclui a empresa sem estagio gravado … |
| `src/components/lux/company-detail/strength.test.ts` | 8 | normalizeStrength · trata %s como alta · trata %s como baixa · texto desconhecido, vazio e nulo caem no meio … |
| `src/components/lux/deals/__tests__/DealTasksPanel.test.tsx` | 8 | DealTasksPanel · recusar a confirmacao nao apaga a tarefa · oferece adicionar ao calendario a tarefa com vencimento · nao oferece calendario para tarefa concluida … |
| `src/components/lux/layout/__tests__/Header.test.tsx` | 8 | Header · renders user initial when no avatar · renders avatar component when url provided · calls onOpenMobileSidebar on menu click … |
| `src/components/lux/lusha/__tests__/historyUtils.fuzz.test.ts` | 8 | R35 fuzz — historyUtils robusto contra payloads adversos · filterHistory nunca lança e retorna subconjunto válido · filterHistory com janelas inválidas não estoura · formatDurationMs blindado contra NaN/negativos/infinito … |
| `src/components/lux/monitoring/__tests__/CircuitBreakerHistoryCard.test.tsx` | 8 | circuitBreakerHistory · resume tempo degradado, aberturas e pico por serviço · agrupa capturas do mesmo minuto num ponto da série · informa o período realmente coberto … |
| `src/components/lux/monitoring/__tests__/DlqHealthCard.test.tsx` | 8 | DlqHealthCard · renderiza título e severidade  · mostra severidade  · exibe o valor de itens pendentes … |
| `src/components/lux/monitoring/__tests__/cronFreshness.test.ts` | 8 | expectedIntervalSecs · lê a cadência das formas usadas no projeto · devolve null para expressão fora do subconjunto suportado · evaluateCronFreshness … |
| `src/components/lux/stakeholders/__tests__/ContactHistory.test.tsx` | 8 | E100 — gaveta Histórico do contato · não renderiza nem busca nada enquanto o cartão está fechado · avisa que está carregando · mostra erro em vez de gaveta vazia … |
| `src/hooks/__tests__/useLeadScoreModel.test.ts` | 8 | useLeadScoreModel · busca o modelo ativo pela RPC escopada na organizacao · retorna null quando a organizacao ainda nao treinou nenhum modelo · descarta a linha em branco que a RPC devolve sem modelo ativo … |
| `src/hooks/__tests__/usePermissionsPapelDesconhecido.test.ts` | 8 | usePermissions - papel desconhecido nao e administrador · enquanto as organizacoes carregam, nao se declara admin · se a busca falhou, nao se declara admin · resolve para admin quando o escopo pessoal e confirmado … |
| `src/hooks/__tests__/usePiiRules.test.ts` | 8 | regrasAtivasPii · devolve lista vazia quando o hook ainda nao carregou · descarta regra desligada: so ela nao muda o arquivo exportado · resumoMascaramentoPii … |
| `src/integrations/supabase/__tests__/auditoriaCobertura.test.ts` | 8 | cobertura de auditoria (R1.6) · a migration anexa 44 tabelas de negócio, sem repetição · toda tabela da migration está na lista que o CI cobra · o guard também cobra as 20 tabelas que já tinham trilha (regressão) … |
| `src/integrations/supabase/__tests__/consentimentoNoEnvio.test.ts` | 8 | campaign-dispatch respeita o consentimento revogado · consulta o estado vigente escopado pela org e pela finalidade de e-mail · revogação encerra a sequência sem enviar e sem inflar opt-out · regra padrão do consentimento não bloqueia quem nunca registrou … |
| `src/integrations/supabase/__tests__/withOrg.registry.test.ts` | 8 | withOrg registry ↔ banco (sincronia multi-tenant) · classifica TODA tabela com organization_id em exatamente um conjunto · não classifica a mesma tabela em mais de um conjunto · toda tabela ESCOPADA realmente possui organization_id no banco … |
| `src/lib/__tests__/dashboard-layout.test.ts` | 8 | layout do dashboard · sem ocultos, todos aparecem na ordem salva · esconde o widget pedido sem perder a ordem dos demais · reordenar visiveis mantem os ocultos no fim, na ordem original … |
| `src/lib/__tests__/ical.test.ts` | 8 | ical · escapa os caracteres reservados e quebra de linha · formata data em UTC sem milissegundos · monta calendario com inicio, fim padrao de 30 minutos e CRLF … |
| `src/lib/__tests__/orgErrorHandler.e2e.test.ts` | 8 | orgErrorHandler — E2E switching de org durante edição · mostra toast quando UPDATE falha após troca de org no meio da edição · ação  · handler global captura unhandledrejection com OrgMismatchError e mostra toast … |
| `src/lib/__tests__/reportarErro.test.ts` | 8 | reportarErro (etapa 291) · origem de consulta do React Query e aceita e chega no corpo · extrai mensagem e stack de um Error · aceita string, objeto com message e valor primitivo … |
| `src/lib/resilience/autotune.test.ts` | 8 | autotune - score · recompensa sucesso e penaliza DLQ/SLA · autotune - enumeração · descarta políticas com cap menor que base … |
| `src/pages/__tests__/PrivacyPolicy.test.tsx` | 8 | página pública de privacidade · publica nome e contato do encarregado (art. 41, §1) · tem todas as seções que o titular precisa ler · nomeia todos os operadores que recebem dado, não só a infraestrutura … |
| `supabase/functions/_shared/__tests__/acesso-cron-ou-admin.test.ts` | 8 | autorizarCronOuUsuario (A-086) · libera o agendador sem resolver JWT nenhum · libera a pessoa autenticada · recusa com 401 quem nao tem sessao … |
| `supabase/functions/_shared/__tests__/cnpja-client.test.ts` | 8 | cnpja-client · usa a base aberta sem chave e a autenticada com chave · só manda Authorization quando há chave · devolve o status e o corpo do CNPJá … |
| `supabase/functions/_shared/__tests__/crm-funil.test.ts` | 8 | dominioDoEmail: dominio da empresa · dominioDoEmail: provedor gratuito nao identifica empresa · dominioDoEmail: entrada invalida · digitosTelefone: sobrevive a formatacao … |
| `supabase/functions/_shared/__tests__/fetch-timeout.test.ts` | 8 | fetchComPrazo · desiste no prazo com erro nomeado em vez de esperar para sempre · devolve a resposta e repassa método, cabeçalhos e corpo quando o destino responde · não engole erro de rede como tempo-limite … |
| `supabase/functions/_shared/__tests__/instagram-config-hash.test.ts` | 8 | normalizeTarget: trim, lowercase, remove @ e # · clampLimit: default, floor, ceil e truncamento · computeConfigHash: mesma tupla ⇒ mesmo hash (estabilidade) · computeConfigHash: invariante a variações de forma do target … |
| `supabase/functions/_shared/__tests__/leitura-com-teto.test.ts` | 8 | lerTextoComTeto (A-029) · lê o corpo inteiro quando cabe no teto · corta no teto e avisa que truncou · para de ler um fluxo sem fim em vez de encher a memória … |
| `supabase/functions/_shared/__tests__/lista-destinatarios.test.ts` | 8 | emailValido · recusa vazio, sem @ e sem dominio · montarDestinatarios · inclui contato ativo com email valido e empresa ativa … |
| `supabase/functions/_shared/__tests__/scrape-results-save.test.ts` | 8 | saveScrapeResults: grava empresas e resultados com org e job do chamador · saveScrapeResults: linha recusada nao vira resultado nem some do log · saveScrapeResults: sem job grava a empresa e nao tenta scrape_results · saveScrapeResults: lote vazio devolve zero sem tocar no banco … |
| `supabase/functions/_shared/__tests__/web-scrape-conferir-schema.test.ts` | 8 | conferirComSchema (E076 / I05-F1) · mantem so as chaves pedidas e devolve as fora do schema em descartados · descarta campo pedido com tipo errado e informa o esperado · aceita campo pedido que a IA omitiu (nao aparece em mantidos nem em descartados) … |
| `supabase/functions/instagram-enqueue/__tests__/entrada.test.ts` | 8 | instagram-enqueue: entrada · prazo (SLA) de %s com 100 itens é %i s · sla_seconds informado vence o calculado, e sem limit vale 200 itens · limit fora da faixa é recusado sem gravar nada … |
| `supabase/functions/public-api/__tests__/publicApiSpec.test.ts` | 8 | spec lista um caminho de busca e um por id para cada recurso de escrita · stakeholders e somente leitura na spec · rotas de identidade e polling existem · relatorios agregados estao na spec com os nomes reais … |
| `supabase/functions/send-scheduled-reports/__tests__/escopo-e-disparo-manual.test.ts` | 8 | send-scheduled-reports: numeros isolados por organizacao · toda consulta de metrica filtra por organization_id · agendamento sem organizacao nao envia · a conta remetente continua presa a organizacao do agendamento … |
| `supabase/functions/sync-espelho/__tests__/espelho-nao-zera.test.ts` | 8 | sync do espelho · recusa rodar sem a credencial da origem · so avanca last_synced_at quando o sync termina inteiro · nao apaga linha do espelho … |
| `supabase/functions/workflow-engine/__tests__/email-para-todas.test.ts` | 8 | e-mail para todas as empresas do fluxo · cria um envio so, com o texto de cada empresa · pula quem recebeu da mesma automacao em outro run, mas nao no mesmo · todas ja abordadas: nao cria envio vazio … |
| `e2e/protected-navigation.spec.ts` | 7 | Navegação protegida — redirecionamento · rota protegida ${route} redireciona para /login sem sessão · rota inexistente renderiza página 404 · Navegação protegida — modo demo … |
| `scripts/inventario/mudou-conteudo.unit.mjs` | 7 | o padrao e o edges.json deste repo · so a data mudou (arquivo numa linha, como o gerador grava) -> false · mudanca real na mesma linha da data -> true · carimbo aninhado e ordem de chaves nao contam; valor aninhado conta … |
| `src/components/automation/__tests__/workflow-templates.test.ts` | 7 | modelos de workflow · todo modelo tem passos e nome proprio · todo modelo declara fase, e so passo de acao fica sem · clonar troca os ids e nao compartilha o config … |
| `src/components/lux/__tests__/AutomationsList.test.tsx` | 7 | AutomationsList · le os workflows escopados pela organizacao ativa e sem itens na lixeira · navega para a tela de automacoes pelo botao Nova · mostra botao de criar workflow no estado vazio e navega … |
| `src/components/lux/__tests__/CompaniesView.test.tsx` | 7 | CompaniesView — P0 Mobile Actions & P1 Score Tooltip · renders the view title · renders Score column header with HelpCircle tooltip · renders export CSV button … |
| `src/components/lux/__tests__/ContagemSemCnpj.test.tsx` | 7 | E101 — contagem exata de empresas sem CNPJ · traduz o filtro para nulo ou vazio no servidor · sem o filtro ligado nao toca em cnpj · mostra a contagem EXATA vinda da RPC, nao a das 20 linhas da pagina … |
| `src/components/lux/__tests__/ErroVersusVazio.test.tsx` | 7 | erro de rede nunca vira estado vazio (A-096) · supressão de e-mail: erro aparece como falha, não como lista vazia · supressão de e-mail: sem erro continua mostrando lista vazia · pipeline: erro nas etapas não vira  … |
| `src/components/lux/__tests__/ErrorBoundary.test.tsx` | 7 | ErrorBoundary · renders children when no error · renders error UI when child throws · shows error message in details … |
| `src/components/lux/__tests__/company-filters-utils.test.ts` | 7 | classificacao de empresa por nota · cada nota cai numa unica faixa · o nivel e derivado da faixa, nunca da tela · o rotulo acompanha o nivel … |
| `src/components/lux/deals/__tests__/StagesManagerDialog.tipo.test.tsx` | 7 | trocaDePosicao · troca as posições de duas etapas vizinhas · não move a primeira para cima nem a última para baixo · ignora id inexistente … |
| `src/components/lux/lusha/DetailsModal.test.tsx` | 7 | DetailsModal · fechado nao renderiza conteudo · certificacoes: titulo, contagem e contexto do decisor · cursos e premios usam o titulo certo … |
| `src/components/lux/lusha/constants.test.ts` | 7 | DEPT_GROUPS (R34) — estrutura e invariantes · expõe exatamente 5 grupos · labels PT-BR canônicos em ordem estável · grupo  … |
| `src/components/lux/monitoring/__tests__/DlqAlertSettingsCard.test.tsx` | 7 | DlqAlertSettingsCard · renderiza título e campos de configuração · chama a mutação de salvar com valores saneados ao clicar em Salvar · desabilita edição para não-administradores … |
| `src/components/lux/monitoring/__tests__/MonitoringView.test.tsx` | 7 | MonitoringView com fontes reais · a saúde da API inclui o teste automático, que detecta a API fora do ar · sem nenhuma fonte: selo fica em  · fila morta em nível crítico derruba o selo … |
| `src/components/lux/monitoring/__tests__/slaRiskAnalysis.test.ts` | 7 | detectSlaRisk · sinaliza fila cujo p95 excede o SLA configurado · não sinaliza quando o p95 está dentro do SLA · respeita a tolerância percentual … |
| `src/components/lux/onboarding/__tests__/BoasVindasMembro.test.tsx` | 7 | BoasVindasMembro (onboarding pós-aceite) · não abre quando não há marca de convite aceito · abre após o convite aceito e apresenta a organização e o papel · mostra o convite de time somente para admin … |
| `src/components/lux/settings/__tests__/AuditLogExportPanel.test.tsx` | 7 | AuditLogExportPanel — aviso de mascaramento · avisa que o arquivo sai mascarado quando ha regra ligada · nao avisa nada quando nenhuma regra esta ligada · AuditLogExportPanel — previa do volume … |
| `src/hooks/__tests__/useCnpjEnrichFailures.test.ts` | 7 | useCnpjEnrichFailures · lista apenas o que terminou sem dados, nao o que ainda esta na fila · nao consulta empresas quando a fila nao tem falha · procura o CNPJ com e sem mascara, porque companies.cnpj e texto livre … |
| `src/hooks/__tests__/useDealsSeed.test.ts` | 7 | useDealStages - auto-preenchimento (etapas 195/196) · cria as etapas padrao uma unica vez mesmo com lista vazia nova a cada render · avisa o usuario e nao repete a tentativa quando a funcao do banco falha · nao semeia quando o funil ja tem etapas … |
| `src/hooks/__tests__/useEspelhoEntidades.test.ts` | 7 | view espelho registrada em todos os pontos de navegação · está no registry de views · é reconhecida como view válida · mostra o aviso da demonstração em vez de tela vazia … |
| `src/hooks/__tests__/useRecentViews.test.ts` | 7 | useRecentViews · starts with empty recent views · tracks a viewed page · deduplicates on revisit and moves to front … |
| `src/hooks/__tests__/useScheduledReports.test.ts` | 7 | useScheduledReports.sendNow · dispara a edge function com o report_id e avisa o envio · nao anuncia envio quando o periodo ja foi enviado (skipped) · mostra a falha devolvida pela funcao em vez de sucesso … |
| `src/hooks/__tests__/useStatusPage.test.ts` | 7 | useSaveIncident / divulgacao na pagina publica · nao manda is_public quando o chamador nao decidiu (incidente nasce interno) · manda is_public = true quando o admin decide divulgar · permite tirar da pagina publica (is_public = false) num incidente existente … |
| `src/integrations/supabase/__tests__/statusPublicoIncidentes.test.ts` | 7 | get_public_status() nao devolve incidente de outra organizacao · filtra por is_public no bloco de incidentes · continua escondendo incidente na lixeira · nao expoe a organizacao do incidente no payload publico … |
| `src/integrations/supabase/__tests__/withOrg.readGuard.test.ts` | 7 | withOrg - leitura sem organizacao ativa · lanca MissingOrgContextError no select em tabela org-escopada · nao chega a montar a consulta no cliente · avisa o handler global antes de lancar … |
| `src/lib/push-notifications.test.ts` | 7 | urlBase64ParaBytes · converte base64url para os bytes originais · trata  · aceita chave VAPID de 65 bytes (formato real do navegador) … |
| `src/lib/__tests__/enrichmentCost.test.ts` | 7 | enrichmentCost · usa o nome comercial do provider e devolve o slug desconhecido · mostra 4 casas abaixo de um centavo para nao exibir custo zero · substitui valor invalido por zero em vez de quebrar a tela … |
| `src/lib/__tests__/orgErrorHandler.audit.test.ts` | 7 | recordOrgViolation — resiliência fire-and-forget · não quebra quando RLS rejeita o insert (retorno {error}) · não quebra quando o insert rejeita (rede/offline) · não quebra quando supabase.from(...).insert lança síncrono … |
| `src/lib/__tests__/permissions.test.ts` | 7 | matriz de permissoes · cobre todos os papeis e recursos sem buraco · gerente opera os dados de negocio, inclusive excluir · gerente nao administra o workspace … |
| `src/lib/__tests__/rlsRegistrySync.test.ts` | 7 | registry RLS frontend x edge · nenhuma lista tem tabela repetida · nenhuma tabela é testada e isenta ao mesmo tempo · toda tabela do registry do frontend é conhecida pelo runner … |
| `src/lib/__tests__/signal-groups.test.ts` | 7 | agruparPorEmpresa · reune a mesma empresa e conta por forca · junta nomes iguais com caixa e espacos diferentes · ordena por sinais fortes e depois por volume … |
| `src/lib/__tests__/utils.test.ts` | 7 | cn (class merge utility) · merges class names · handles conditional classes · deduplicates conflicting tailwind classes … |
| `src/tests/load-stress.test.ts` | 7 | load-stress: motor de resiliência · processa 500 cenários em menos de 5s (throughput >= 100 cenários/s) · mantém sucesso >= 70% no agregado com política default · cenários client_4xx com failureRate 0.95 vão majoritariamente para DLQ (comportamento correto) … |
| `supabase/functions/_shared/__tests__/apify-gateway.test.ts` | 7 | fault: rate_limit_429 em startActorRun · fault: timeout em startActorRun respeita timeoutMs · fault: actor_run_failed marca run como FAILED e propaga no poll · fault: empty_dataset devolve [] em getDatasetItems … |
| `supabase/functions/_shared/__tests__/chaos.stress.test.ts` | 7 | Chaos determinístico — stress · A1: Determinismo em 1.000 amostras · A2: Distribuição rate=0.01 em 20.000 tasks dentro de [0.005, 0.020] · A3: Bordas rate=0 e rate=1 em 500 tasks … |
| `supabase/functions/_shared/__tests__/companies-upsert.test.ts` | 7 | upsertCompanies: usa place_id quando o banco aceita · upsertCompanies: cai para name_source quando place_id da 42P10 · upsertCompanies: sem constraint, insere quando a empresa ainda nao existe · upsertCompanies: sem constraint, atualiza quando a empresa ja existe … |
| `supabase/functions/_shared/__tests__/contrato-dos-endpoints.test.ts` | 7 | contrato de entrada dos endpoints · a tabela cobre endpoints distintos · aceita o payload que o chamador real manda · recusa campo obrigatório ausente com campo_obrigatorio … |
| `supabase/functions/_shared/__tests__/download-de-export-so-do-dono.test.ts` | 7 | A-006: download de export so do proprio arquivo · a edge monta o caminho canonico a partir do usuario da sessao · a edge recusa quando o file_url guardado nao e o canonico · o download usa o caminho canonico, nao o file_url cru … |
| `supabase/functions/_shared/__tests__/envelope-no-banco.test.ts` | 7 | envelope do webhook: TypeScript e banco dizem a mesma coisa · a migration existe e declara a função do envelope · as chaves da %s batem · a v1 continua com exatamente três chaves nos dois lados … |
| `supabase/functions/_shared/__tests__/log-mascara.test.ts` | 7 | logEstruturado (E178) · nao deixa e-mail nem telefone chegarem ao stdout · limpa dado pessoal que veio nos extras · preserva trace_id e ts … |
| `supabase/functions/_shared/__tests__/reviews-da-raspagem.test.ts` | 7 | reviews da raspagem do Google Maps · normaliza o formato aninhado do provedor · aceita a grafia user_reviews, autor em texto e epoch em segundos · descarta avaliacao sem nota e sem texto … |
| `supabase/functions/_shared/__tests__/teto-de-credito-aplicado.test.ts` | 7 | teto de crédito aplicado nas edges pagas (A-063) · %s consulta o teto antes da chamada paga · %s recusa quando o teto não libera · a busca do Oráculo registra o volume no mesmo ledger que o teto lê … |
| `supabase/functions/cnpj-enrich/__tests__/cache.test.ts` | 7 | cnpj-enrich: cache, consulta e fila · cache válido responde %s sem consultar o fornecedor · CNPJ inexistente já conhecido responde 404 sem consultar · cache vencido consulta de novo e renova por 30 dias … |
| `supabase/functions/dlq-alerts/__tests__/decisao.test.ts` | 7 | dlq-alerts: decisão de alerta · dispara quando todas as leituras chegam ao limite (igual já conta) · não dispara se uma das leituras ficou abaixo do limite · não dispara com histórico menor que o número de leituras pedido … |
| `supabase/functions/gmaps-proxy/__tests__/retry-reenfileira-e038.test.ts` | 7 | gmaps-proxy?action=retry · e aceita pelo contrato da query string · so aceita job cancelado ou falho (maquina de estados) · limpa o external_id e devolve o job para pending … |
| `supabase/functions/hubspot-sync/__tests__/sync-automatico.test.ts` | 7 | sync automatico · agenda o job de 6 em 6 horas · dispara so para organizacao com integracao habilitada · resolve a chave no vault em vez de versionar segredo … |
| `supabase/functions/public-api/__tests__/reports.test.ts` | 7 | relatorios declara os nomes esperados · summary soma empresas, raspagens, workflows e campanhas · funnel calcula taxas por etapa sobre os envios · sectors agrupa por setor e ordena por volume … |
| `supabase/functions/webhook-dispatcher/__tests__/payload-do-destino.test.ts` | 7 | reconhece o destino pelo host da URL · Slack recebe text obrigatorio e nao o JSON cru · Teams manda MessageCard com facts · Discord manda content … |
| `supabase/functions/workflow-engine/__tests__/aviso-de-automacao-por-email.test.ts` | 7 | aviso de automação chega pelo canal escolhido (A-078) · ${nome}: lê todos os canais ligados, não só um · ${nome}: trata o canal e-mail com transporte de verdade · ${nome}: trata o canal push chamando o transporte que existe … |
| `supabase/functions/workflow-engine/__tests__/historico-de-nota.test.ts` | 7 | historico de nota ipc · o recalculo manual grava com origem recalculo · o motor grava com origem workflow · os dois guardam a nota anterior e a nova, nao so a nova … |
| `e2e/mobile-screens.spec.ts` | 6 | Celular — telas principais · painel inicial mostra o bloco de visao geral no celular · lista de empresas cabe na largura do celular sem rolagem horizontal · lista de empresas troca os botoes por menu de acoes no celular … |
| `e2e/workflow-editor.spec.ts` | 6 | E393 — editor de passos do Workflow · sem passos, não deixa criar · os nove tipos de passo entram na ordem escolhida e liberam a criação · o que a tela monta chega inteiro na criação … |
| `src/components/automation/__tests__/WorkflowEditor.filtro.test.tsx` | 6 | WorkflowEditor — configuracao do passo de filtro · mostra campo, operador e valor para o passo filter · guarda no passo filter o valor digitado · filtro por resposta troca operador e valor por uma escolha simples … |
| `src/components/automation/__tests__/WorkflowEditor.ordem.test.tsx` | 6 | WorkflowEditor — reordenar passos (E102) · mostra alça de arraste para cada passo quando editável · não mostra alça em modo somente leitura · os botões subir e descer continuam mudando a ordem salva … |
| `src/components/lux/__tests__/AppBreadcrumbs.avancar.test.tsx` | 6 | AppBreadcrumbs - avançar (F30) · sem histórico para frente não mostra o botão Avançar · com histórico para frente mostra o botão e dispara onGoForward · Alt+ArrowRight dispara onGoForward quando há histórico para frente … |
| `src/components/lux/__tests__/CommandPalette.busca.test.tsx` | 6 | CommandPalette — busca no servidor (A-090) · abre com o texto do cabeçalho e manda o termo ao servidor · escolher a empresa pede a abertura dela, não só a troca de tela · ações rápidas pedem o formulário da tela de destino … |
| `src/components/lux/__tests__/CompanyTable.integration.test.tsx` | 6 | CompanyTable — integração de virtualização com scroll · renderiza apenas uma janela de linhas, não a lista inteira · mostra os primeiros itens no topo e esconde os itens distantes · revela itens mais abaixo após rolar e recicla os do topo … |
| `src/components/lux/__tests__/DataError.test.tsx` | 6 | DataError · renders default error message · renders custom error message · renders retry button when onRetry provided … |
| `src/components/lux/__tests__/DemoRouteBanner.test.tsx` | 6 | DemoRouteBanner · aparece nas rotas de página própria sem dados de exemplo · ignora barra final na comparação da rota · não aparece fora da demonstração nem em rotas cobertas por dados de exemplo … |
| `src/components/lux/__tests__/EmptyState.test.tsx` | 6 | EmptyState · renders title and description · renders action button when actionLabel and onAction provided · renders multiple action buttons … |
| `src/components/lux/__tests__/LuxImage.test.tsx` | 6 | LuxImage · mostra fallback quando não há src · mostra o ícone de fallback (não o texto N/A) quando o consumidor passa fallbackIcon · troca para o fallback quando a imagem falha (antes ficava um buraco vazio) … |
| `src/components/lux/__tests__/RunEventsTimeline.test.tsx` | 6 | RunEventsTimeline (A-108) · mostra vazio quando o run nao tem evento gravado · distingue falha de consulta de lista vazia · nao consulta o banco enquanto a linha do tempo esta fechada … |
| `src/components/lux/campaigns/__tests__/CampaignRecipientsDrawer.test.tsx` | 6 | CampaignRecipientsDrawer · mostra estado vazio quando a campanha nao tem destinatarios · mostra o badge de verificacao em cada destinatario com e-mail · nao oferece verificacao quando o destinatario nao tem e-mail … |
| `src/components/lux/lusha/notificacoes/__tests__/preferenciasDeNotificacao.conta.test.tsx` | 6 | preferências do Oráculo na conta (E051) · migra o valor que estava só no navegador para a conta · lê da conta sem sobrescrever o que outra máquina gravou · diálogo de preferências ligado na tela do Oráculo (#877) … |
| `src/components/lux/map/__tests__/centroDoRaio.test.ts` | 6 | recorte do raio com centro escolhido · mantem a empresa dentro do raio de 50 km · exclui a empresa de Sao Paulo com centro em Curitiba e raio de 50 km · inclui a empresa de Sao Paulo com centro em Curitiba e raio de 500 km … |
| `src/components/lux/monitoring/__tests__/InstagramEnqueuePanel.test.tsx` | 6 | InstagramEnqueuePanel — E048 · mostra cada status da fila pelo nome · nao trata window_hours e total como se fossem status · diz o tamanho da fila e a janela em horas … |
| `src/components/lux/monitoring/__tests__/slaHistoryChartData.test.ts` | 6 | buildSlaChartData · retorna vazio para entrada vazia · ordena cronologicamente mesmo com entrada fora de ordem · aplica carry-forward: fila não alterada mantém o último valor … |
| `src/components/lux/organizations/__tests__/MemberRow.suspensao.test.tsx` | 6 | MemberRow — suspensao de vinculo · mostra o selo Suspenso quando scim_active = false · nao mostra o selo Suspenso com vinculo ativo · pede suspensao (ativo=false) ao clicar com vinculo ativo … |
| `src/components/lux/settings/__tests__/AvatarUploader.test.tsx` | 6 | AvatarUploader (F25) · manda a imagem para a edge function e grava a URL devolvida no perfil · recusa formato fora da lista sem chamar a funcao · recusa arquivo acima de 2 MB … |
| `src/hooks/__tests__/desfazerTarefa.test.ts` | 6 | tarefaParaReinserir · devolve a tarefa com tudo o que a pessoa preencheu · nao manda id nem created_at: quem gera é o banco · tarefa concluida volta concluida, com a data original … |
| `src/hooks/__tests__/useDemoDealData.test.ts` | 6 | negocios no modo demonstracao · lista o historico de exemplo sem exigir sessao · negocio sem historico de exemplo devolve lista vazia, nao undefined · adicionar atividade na demonstracao nao grava no banco e aparece na sessao … |
| `src/hooks/__tests__/useNotificationCount.teto.test.ts` | 6 | useNotificationCount conta não lidas sem saturar no teto (E393) · com 193 não lidas o número exato chega ao sino (não trava em 100) · zero não lidas devolve 0 · erro do banco propaga (não vira zero silencioso) … |
| `src/hooks/__tests__/useScrapeQueueJobs.test.ts` | 6 | useScrapeQueueJobs · usa o prefixo que o realtime de scrape_jobs invalida · nao consulta quando nenhuma tarefa tem job ligado · deduplica e ordena os ids para a chave nao variar com a ordem da fila … |
| `src/hooks/__tests__/useSidebarState.test.ts` | 6 | useSidebarState · starts expanded by default · toggles collapse state · persists collapsed state to localStorage … |
| `src/hooks/__tests__/useWorkspaceActivity.test.ts` | 6 | classificaAtividade (A-105) · convite criado vira  · revogação é lida pela virada de revoked · aceite é lido pelo accepted_at que apareceu … |
| `src/lib/graficosParaPDF.test.ts` | 6 | snapshot dos gráficos no PDF (F4) · usa o <h3> do card como título do gráfico · cai no título posicional quando o card não tem <h3> · serializa com xmlns e tamanho explícito … |
| `src/lib/taxaPorEtapa.test.ts` | 6 | conversao entre etapas do funil (F21) · calcula a taxa de cada transicao, nao o acumulado · arredonda para uma casa decimal · devolve null quando a etapa anterior esta zerada … |
| `src/lib/__tests__/aviso.test.ts` | 6 | aviso — E047 · traduz o erro tecnico em ingles do banco · traduz erro de sessao expirada · nao inventa frase para erro desconhecido: devolve o texto original … |
| `src/lib/__tests__/campaign-start.test.ts` | 6 | data de inicio da campanha · converte AAAA-MM-DD para meio-dia UTC, sem escorregar de dia em fuso negativo · devolve null para campo vazio ou incompleto, para o banco receber null · recusa data impossivel em vez de deixar o Date normalizar … |
| `src/lib/__tests__/csv.test.ts` | 6 | buildCsv · prepends a UTF-8 BOM for Excel/PT-BR compatibility · quotes cells containing comma, quote, newline or semicolon · neutralizes formula injection (CSV injection) … |
| `src/lib/__tests__/csvGeradores.test.ts` | 6 | buildReportCsv — fórmula neutralizada · neutraliza a fonte vinda de fora e mantém números negativos · buildCsv — fórmula neutralizada · neutraliza texto externo sem corromper número … |
| `src/lib/__tests__/demoViews.test.ts` | 6 | shouldShowDemoNotice · avisa nas views sem dados de exemplo quando a demonstração está ativa · não avisa nas views que têm dados de exemplo · abre Configuracoes na demonstração: a aba da conta le só a própria sessão … |
| `src/lib/__tests__/jobReportCsv.test.ts` | 6 | montarRelatorioDoJob (A-087/A-089) · neutraliza formula em nome de empresa raspado · nao corrompe numero negativo legitimo · escapa aspas e virgula sem quebrar a coluna … |
| `src/lib/__tests__/pipeline-funnel.test.ts` | 6 | funil por etapa do pipeline · ordena pelas posicoes das etapas e conta os negocios · agrupa etapas duplicadas na mesma posicao · negocio sem etapa conhecida vira linha  … |
| `src/lib/__tests__/registroDeExportacao.test.ts` | 6 | registrarDownload (E177) · grava ator, empresa, tela e linhas na função de auditoria · não falha o download quando a auditoria devolve erro · não falha o download quando a chamada lança … |
| `src/lib/__tests__/tecladoDeBotao.test.ts` | 6 | tecladoComoBotao (E090) · abre com Enter · abre com Espaço e não deixa a página rolar · ignora as demais teclas … |
| `supabase/functions/_shared/__tests__/aviso-por-push.test.ts` | 6 | avisarPorWebPush (A-078) · chama push-send com a organizacao e o usuario do aviso · não considera entregue quando ninguém está inscrito · devolve o motivo quando push-send recusa, sem lançar … |
| `supabase/functions/_shared/__tests__/chaos.chi2.test.ts` | 6 | Chaos — χ² & colisões (Rodada #20) · χ² para rate=${rate} em ${N} tasks (erro relativo < 5%) · rate=0 absoluto (0 hits em 5.000) · rate=1 absoluto (5.000/5.000) … |
| `supabase/functions/_shared/__tests__/chaos.test.ts` | 6 | shouldInjectChaos · é determinístico para o mesmo task_id · respeita rate=0 (nunca injeta) · respeita rate=1 (sempre injeta) … |
| `supabase/functions/_shared/__tests__/crm-empresa.test.ts` | 6 | dominio: tira protocolo, www e caminho · dominio: aceita site sem protocolo · dominio: sem site ou sem ponto devolve null · texto vazio vira undefined para nao sobrescrever campo no CRM … |
| `supabase/functions/_shared/__tests__/guard-centralizado-aplicado.test.ts` | 6 | guard centralizado do banco · revoga exatamente as 28 funcoes de manutencao · toda revogacao tira tambem PUBLIC, anon e authenticated · as quatro RPCs da UI so sao revogadas quando ainda nao foram liberadas … |
| `supabase/functions/_shared/__tests__/hiker-normalize-extra.test.ts` | 6 | hashtags/mentions: unicode preservado, case lowercased, dedup · hashtags: extraídos do caption combinam com o campo  · hashtag(): tag do contexto entra como primeira hashtag sem duplicar · reply threads: parentCommentId resolvido em N níveis … |
| `supabase/functions/_shared/__tests__/lead-score-context.test.ts` | 6 | contexto do lead score por IA · manda nome e empresa preenchidos · nunca manda undefined nos campos do contato · deriva os indicadores de contato do que existe … |
| `supabase/functions/_shared/__tests__/notification-preferences.test.ts` | 6 | tipo sem preferencia nunca e silenciado (alerta operacional) · preferencia desligada bloqueia o tipo correspondente · avisos do banco tem preferencia propria (A-058) · preferencia ausente herda o padrao … |
| `supabase/functions/_shared/__tests__/organizacao-ativa.test.ts` | 6 | E015 — organizacao ativa · organizacao informada e do usuario: usa a informada · organizacao alheia: recusa 403 sem cair na padrao · sem organizacao informada: usa a padrao do usuario … |
| `supabase/functions/_shared/__tests__/pagina-de-link-invalido.test.ts` | 6 | pagina de link invalido (A-079) · usa o status HTTP certo para cada motivo · fala português com quem clicou, e diz o que fazer · não carrega script nem recurso externo … |
| `supabase/functions/_shared/__tests__/portao-admin-de-plataforma.test.ts` | 6 | portão de admin de plataforma (A-001, A-002) · %s decide pelo papel de plataforma · %s não usa papel de organização como portão · rls-tests não usa senha fixa nas contas reais que cria … |
| `supabase/functions/_shared/__tests__/preferencia-dos-avisos-do-banco.test.ts` | 6 | preferencia dos avisos gerados pelo banco · padrao liga enriquecimento e lembrete de tarefa · desligar na tela bloqueia o aviso · preferencia ausente herda o padrao (avisa) … |
| `supabase/functions/_shared/__tests__/registro-de-pulo-do-relatorio.test.ts` | 6 | registrarPuloDoRelatorio (A-062) · grava a execucao pulada com o motivo, para a aba mostrar por que nada saiu · nao repete a linha quando o periodo ja esta registrado (cron roda a cada 15 min) · nao derruba o lote quando a gravacao falha — so avisa … |
| `supabase/functions/_shared/__tests__/retry-classification.test.ts` | 6 | rede ou timeout sem status continua sendo tentado · erro do servidor do destino (5xx) continua sendo tentado · 4xx de requisicao errada nao e tentado de novo · 408, 425 e 429 sao transitorios … |
| `supabase/functions/_shared/__tests__/template-campanha.test.ts` | 6 | personalizarModelo · troca todas as variaveis oferecidas pela tela de modelos · mantem {{nome}} como primeiro nome e aceita espacos e maiusculas · variavel sem dado vira vazio, nunca o texto cru … |
| `supabase/functions/_shared/__tests__/validacao-de-entrada-guarda.test.ts` | 6 | validacao de entrada das edge functions · encontra as edge functions · nenhuma funcao critica le o corpo sem validacao · as funcoes criticas existem … |
| `supabase/functions/_shared/__tests__/webhook-sem-pular-para-rede-interna.test.ts` | 6 | A-007: webhook nao sai para a rede interna nem depois de redirecionar · usa o envelope que revalida cada salto · nao chama fetch cru para a URL do webhook · continua checando a URL cadastrada antes de gastar tentativa … |
| `supabase/functions/gmaps-proxy/__tests__/trace-id-correlacionado.test.ts` | 6 | gmaps-proxy: trace_id correlacionado · importa o leitor de trace da requisicao · nao gera trace novo ignorando o recebido · usa o trace da requisicao e so gera quando falta … |
| … +242 linhas — lista completa em `context.json` | | |

## L. Eventos de webhook tratados (contratos com sistemas externos)

_nenhum item encontrado_

## M. Efeitos colaterais (e-mail, SMS, cobrança, fila — não são idempotentes por padrão)

| Chamada | Arquivo |
|---|---|
| `notify` | `src/components/automation/WorkflowEditor.tsx` |
| `notify` | `src/components/automation/workflow-templates.ts` |
| `invoke(` | `src/components/lux/CampaignsView.tsx` |
| `sendEmail` | `src/components/lux/CompanyDetailModal.tsx` |
| `invoke(` | `src/components/lux/IntentSignalsView.tsx` |
| `notifyLongSearch` | `src/components/lux/LushaIntelligenceView.tsx` |
| `invoke(` | `src/components/lux/OrganizationsView.tsx` |
| `invoke(` | `src/components/lux/StakeholderFinderView.tsx` |
| `invoke(` | `src/components/lux/campaigns/BulkEmailWriter.tsx` |
| `invoke(` | `src/components/lux/campaigns/CampaignRecipientsDrawer.tsx` |
| `invoke(` | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx` |
| `invoke(` | `src/components/lux/deals/DealDetailDrawer.tsx` |
| `invoke(` | `src/components/lux/integrations/DeliverabilityCheckDialog.tsx` |
| `invoke(` | `src/components/lux/integrations/DisconnectAccountDialog.tsx` |
| `invoke(` | `src/components/lux/integrations/EmailAccountsPanel.tsx` |
| `invoke(` | `src/components/lux/integrations/OAuthSandboxPanel.tsx` |
| `invoke(` | `src/components/lux/lusha/EmailVerifyBadge.tsx` |
| `notifyOnCancel` | `src/components/lux/lusha/notificacoes/PreferenciasDeNotificacoesDialog.tsx` |
| `notifyOnFailure` | `src/components/lux/lusha/notificacoes/PreferenciasDeNotificacoesDialog.tsx` |
| `notifyLongSearch` | `src/components/lux/lusha/notificacoes/preferenciasDeNotificacao.ts` |
| `notifyOnCancel` | `src/components/lux/lusha/notificacoes/preferenciasDeNotificacao.ts` |
| `notifyOnFailure` | `src/components/lux/lusha/notificacoes/preferenciasDeNotificacao.ts` |
| `invoke(` | `src/components/lux/monitoring/InstagramConnectionPanel.tsx` |
| `invoke(` | `src/components/lux/monitoring/InstagramEnqueuePanel.tsx` |
| `invoke(` | `src/components/lux/monitoring/JobDetailsSheet.tsx` |
| `invoke(` | `src/components/lux/monitoring/QaHistoryPanel.tsx` |
| `invoke(` | `src/components/lux/monitoring/VaultCookiesPanel.tsx` |
| `invoke(` | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| `invoke(` | `src/components/lux/settings/AvatarUploader.tsx` |
| `invoke(` | `src/components/lux/settings/CrmPanel.tsx` |
| `notify` | `src/components/lux/workflows/WorkflowCard.tsx` |
| `invoke(` | `src/hooks/useAuditLogStreams.ts` |
| `invoke(` | `src/hooks/useDlqReplay.ts` |
| `notifyOnCancel` | `src/hooks/useLushaNotifPrefs.ts` |
| `notifyOnFailure` | `src/hooks/useLushaNotifPrefs.ts` |
| `invoke(` | `src/hooks/useMessageChannels.ts` |
| `invoke(` | `src/hooks/usePushSubscription.ts` |
| `invoke(` | `src/hooks/useRateLimit.ts` |
| `notify` | `src/hooks/useRealtimeScrapeJobs.ts` |
| `invoke(` | `src/hooks/useScheduledReports.ts` |
| `invoke(` | `src/hooks/useWebhooks.ts` |
| `invoke(` | `src/lib/api/execucoes.ts` |
| `notify` | `src/lib/api/workflows.ts` |
| `invoke(` | `src/pages/AdminCompanies.tsx` |
| `invoke(` | `src/pages/EmbedBI.tsx` |
| `sendMail` | `supabase/functions/_shared/email-da-organizacao.ts` |
| `notify` | `supabase/functions/_shared/workflow-steps.ts` |
| `enqueue(` | `supabase/functions/ai-agent/index.ts` |
| `sendMail` | `supabase/functions/campaign-dispatch/index.ts` |
| `notifyRows` | `supabase/functions/org-violation-alerts/index.ts` |
| `sendNotification` | `supabase/functions/push-send/index.ts` |
| `mercadopago` | `supabase/functions/technographics-detect/index.ts` |
| `slack.com` | `supabase/functions/webhook-dispatcher/payload-do-destino.ts` |
| `notifyError` | `supabase/functions/workflow-engine/execucao.ts` |
| `notify` | `supabase/functions/workflow-engine/index.ts` |
| `notifyError` | `supabase/functions/workflow-engine/index.ts` |
| `notify_on_scrape_import` | `supabase/migrations/20260331104943_bad1a93f-0ffb-4464-9289-e3fc1ccfe273.sql` |
| `notify_on_enrichment` | `supabase/migrations/20260331113407_e60b6db5-9894-4230-8999-6f5365d420a3.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20260331113407_e60b6db5-9894-4230-8999-6f5365d420a3.sql` |
| `notify_on_scrape_import` | `supabase/migrations/20260331113456_de65eef0-aa9f-4757-a972-321770e4365c.sql` |
| `notify_on_enrichment` | `supabase/migrations/20260404121419_e1e0de78-f9e7-471c-8922-4c966024385a.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20260404121419_e1e0de78-f9e7-471c-8922-4c966024385a.sql` |
| `notify_on_enrichment` | `supabase/migrations/20260405144948_934c8ede-500a-4593-afdb-6f219e284fbc.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20260405144948_934c8ede-500a-4593-afdb-6f219e284fbc.sql` |
| `notify_on_enrichment` | `supabase/migrations/20260711182448_78ef4fa7-e466-45a0-a375-8906c868d031.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20260711182448_78ef4fa7-e466-45a0-a375-8906c868d031.sql` |
| `notify_on_enrichment` | `supabase/migrations/20260711182609_359679b5-9ff3-4263-abe3-752986dea8b8.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20260711182609_359679b5-9ff3-4263-abe3-752986dea8b8.sql` |
| `notify_on_enrichment` | `supabase/migrations/20260711185013_f352702d-a680-4b7a-916a-0de5cfc603b7.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20260711185013_f352702d-a680-4b7a-916a-0de5cfc603b7.sql` |
| `notify_on_enrichment` | `supabase/migrations/20260712112638_42e21fe1-53f4-4a40-98e2-d60931b3ab61.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20260712112638_42e21fe1-53f4-4a40-98e2-d60931b3ab61.sql` |
| `notify` | `supabase/migrations/20260715190111_34d421ca-d6a1-4754-ad88-4566225925c9.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20260721230244_719383a4-5877-4561-a2f0-368eb1ce49be.sql` |
| `notify` | `supabase/migrations/20261202030000_run_readonly_query_endurecida.sql` |
| `notify_on_enrichment` | `supabase/migrations/20261204180000_revoke_anon_gatilhos.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20261204180000_revoke_anon_gatilhos.sql` |
| `notify_on_enrichment` | `supabase/migrations/20261204220000_anon_apenas_rpcs_publicas.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20261204220000_anon_apenas_rpcs_publicas.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20261205152000_gatilhos_duplicados.sql` |
| `notify_on_enrichment` | `supabase/migrations/20261217050000_notificacao_de_enriquecimento_usa_org_da_empresa.sql` |
| `notify_on_enrichment` | `supabase/migrations/20261217070000_gatilhos_gravam_organizacao_da_linha.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20261217070000_gatilhos_gravam_organizacao_da_linha.sql` |
| `notify_on_enrichment` | `supabase/migrations/20261217110000_avisos_do_banco_respeitam_a_preferencia.sql` |
| `notify_on_workflow_complete` | `supabase/migrations/20261217110000_avisos_do_banco_respeitam_a_preferencia.sql` |
| `notify` | `supabase/migrations/20261217230000_consulta_somente_leitura_sem_cofre_nem_auth_a001.sql` |
| `notify_on_enrichment` | `supabase/migrations/20261224180000_excluir_workspace_arquiva_auditoria.sql` |
| `notify` | `supabase/migrations/20261227134004_consulta_mcp_com_papel_de_leitura_sem_cofre_nem_auth_a001.sql` |

## N. Regras citadas em comentários do código

| Comentário | Arquivo |
|---|---|
| esquecida nao pode mais passar em CI como warning). | `eslint.config.js` |
| * O axe deve enxergar a página já assentada: no primeiro instante após o modo | `playwright-fixture.ts` |
| lugares do front sem existir aqui — o Tailwind nao gerava regra | `tailwind.config.ts` |
| sem regra própria para leaflet/react-leaflet: o rolldown junta o | `vite.config.ts` |
| Etapa 283 do docs/qa/04-PLANO.md (achado G2-2). O limite declarado era | `vitest.config.ts` |
| portao vermelho no primeiro push. Entao o limite virou catraca no piso | `vitest.config.ts` |
| PGRST301/PGRST302: JWT ausente/expirado. 42501: RLS/permissão negada. | `src/App.tsx` |
| parece falha do sistema em vez de falta de permissao. | `src/App.tsx` |
| Deve ser montado DENTRO de <BrowserRouter>. | `src/App.tsx` |
| * Instala o listener de unhandledrejection apenas no client. */ | `src/App.tsx` |
| Antes de tudo: configuracao incompleta deve virar mensagem legivel, nao tela branca. | `src/main.tsx` |
| Difere do MFAEnroll: aqui não cadastramos, apenas verificamos o código. | `src/components/auth/MFAVerify.tsx` |
| Auto-preencher apenas campos vazios (não sobrescreve edição do usuário). | `src/components/lux/AddCompanyDialog.tsx` |
| Compõe uma descrição estruturada apenas se o usuário ainda não digitou nada. | `src/components/lux/AddCompanyDialog.tsx` |
| espaca as chamadas no limite do Nominatim e grava lat/lng das empresas. | `src/components/lux/CompaniesMapView.tsx` |
| Reaproveita a acao `geocode` da edge: ja espaca as chamadas no limite | `src/components/lux/CompaniesMapView.tsx` |
| E101: mesma regra do servidor - 14 digitos contam como CNPJ presente. | `src/components/lux/CompaniesView.tsx` |
| `enriched` apenas quando o provedor respondeu. Empresa sem CNPJ não é | `src/components/lux/CompaniesView.tsx` |
| padrão..." (etapas) ou num pipeline sem nenhum negócio — a tela afirmava que | `src/components/lux/DealsView.tsx` |
| não há negócio quando a consulta é que não respondeu. | `src/components/lux/DealsView.tsx` |
| * Negocio esperando o motivo da perda antes de entrar numa etapa de perdido. */ | `src/components/lux/DealsView.tsx` |
| depois da escolha. Um negocio ja perdido que recebe o motivo nao | `src/components/lux/DealsView.tsx` |
| Validação imediata ao abrir: se a org do registro não bate com a | `src/components/lux/EditCompanyDialog.tsx` |
| A-094: excluir raspagem não pode acontecer num clique só. | `src/components/lux/GmapsScraperView.tsx` |
| a tela não tem como saber se o limite cortou algo. | `src/components/lux/IntentSignalsView.tsx` |
| ── Auto-retry de buscas falhadas (respeita fila + rate-limit) ── | `src/components/lux/LushaIntelligenceView.tsx` |
| ── Helpers de normalização e validação ── | `src/components/lux/LushaIntelligenceView.tsx` |
| mantém v como está — validação abaixo pegará o erro */ } | `src/components/lux/LushaIntelligenceView.tsx` |
| opcional — apenas referência | `src/components/lux/LushaIntelligenceView.tsx` |
| Sessão mais recente — usada apenas como fallback para `activeSessionId`. | `src/components/lux/LushaIntelligenceView.tsx` |
| ── Countdown do rate limit (decrementa 1s a 1s) ── | `src/components/lux/LushaIntelligenceView.tsx` |
| apenas conveniência para evitar 400 previsível. | `src/components/lux/LushaIntelligenceView.tsx` |
| confiável, o que fazia o "cancelar" ser apenas cosmético. | `src/components/lux/LushaIntelligenceView.tsx` |
| página 2 filtraria apenas o que veio na página 2. | `src/components/lux/StakeholderFinderView.tsx` |
| * Limite conhecido: a busca livre não cobre mais um PEDAÇO de etiqueta — | `src/components/lux/StakeholderFinderView.tsx` |
| deve ser persistido); se o servidor ainda responder JSON puro, cai no | `src/components/lux/ai-stream.ts` |
| negocio fechado —, entao a tela so le e filtra; nunca escreve o estagio. | `src/components/lux/company-filters-utils.ts` |
| F4: quanto de cada coorte de entrada virou negocio 0..5 meses depois. | `src/components/lux/analytics/CohortCard.tsx` |
| A RLS de `sales_goals` exige admin para editar e remover; quem nao pode | `src/components/lux/analytics/GoalsTab.tsx` |
| o limite mas nao o aplicava: o excedente era cortado no envio, em silencio. | `src/components/lux/analytics/ScheduledReportsTab.tsx` |
| `active` do registro em edicao: salvar nao pode reativar um relatorio | `src/components/lux/analytics/ScheduledReportsTab.tsx` |
| Negócio ganho: `closed_at` preenchido numa etapa `won`. | `src/components/lux/analytics/useCohort.ts` |
| * Funil construído a partir das etapas de negócio configuradas pela | `src/components/lux/analytics/usePipelineFunnel.ts` |
| misturar pipelines de orgs diferentes somaria etapas de outro negócio. | `src/components/lux/analytics/usePipelineFunnel.ts` |
| Variantes A/B — apenas na primeira etapa de e-mail. */} | `src/components/lux/campaigns/CampaignFormFields.tsx` |
| Falha de carregamento não pode virar "zero" silencioso: os KPIs abaixo | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx` |
| (score, resposta de campanha, negócio ganho/perdido); este painel só mostra o | `src/components/lux/companies/LifecycleFunnel.tsx` |
| só no navegador, a página 2 passa a filtrar apenas o que veio na página 2. | `src/components/lux/companies/companyListFilters.ts` |
| * Limite conhecido: o filtro de cidade compara o trecho antes da primeira | `src/components/lux/companies/companyListFilters.ts` |
| Item 52 (reverificacao 2026-12-05): somente favoritos. `starred` nulo | `src/components/lux/companies/companyListFilters.ts` |
| caso o envio segue liberado (legítimo interesse B2B), igual à regra | `src/components/lux/company-detail/tabs/ConsentTab.tsx` |
| * Fila de proximas melhores acoes dentro do Pipeline. O painel existia apenas | `src/components/lux/deals/AcoesDoDiaPanel.tsx` |
| * Captura do motivo quando o negocio vai para uma etapa de perda (etapa 107). | `src/components/lux/deals/LostReasonPromptDialog.tsx` |
| * Chamado quando o usuario desiste: o negocio nao se move. */ | `src/components/lux/deals/LostReasonPromptDialog.tsx` |
| Dispara validação automática para feedback rápido por perfil | `src/components/lux/integrations/OAuthSandboxPanel.tsx` |
| * Lista snapshots de validação OAuth da organização e permite comparar dois | `src/components/lux/integrations/OAuthSnapshotsPanel.tsx` |
| resumo apenas: o corpo completo da resposta do destino pode conter dado sensível */} | `src/components/lux/integrations/WebhooksPanel.tsx` |
| Etapa 160: a view já recusa quem não tem a permissão — o menu deixa | `src/components/lux/layout/Sidebar.tsx` |
| * Etapa 160: permissão mínima para a view aparecer no menu, na barra lateral e | `src/components/lux/layout/nav-items.ts` |
| * Só entra nesta lista a view que **já** recusa quem não tem a permissão, para | `src/components/lux/layout/nav-items.ts` |
| o portão real é a regra do banco (etapa 138). | `src/components/lux/layout/nav-items.ts` |
| * Requisito de permissão de um item de menu, ou `null` se não há. */ | `src/components/lux/layout/nav-items.ts` |
| ── Tempo médio por domínio (apenas buscas concluídas com sucesso) ── | `src/components/lux/lusha/historico/useHistoricoDeBuscas.ts` |
| * Preferências de notificação, permissão do navegador e o aviso de fim de busca. */ | `src/components/lux/lusha/notificacoes/preferenciasDeNotificacao.ts` |
| lista vazia: a query repete a cada 5s e uma falha de um poll nao pode apagar | `src/components/lux/lusha/oraculo/ResultadosDoOraculoList.tsx` |
| Degradado: serviços bloqueantes prontos, apenas opcionais (LinkedIn) com falha. | `src/components/lux/lusha/oraculo/VaultHealthBanner.tsx` |
| * Raio em km. `0` significa "sem limite" (filtro desligado). */ | `src/components/lux/map/MapFilters.tsx` |
| Verde = lead qualificado. O limite vem da fonte unica do front (etapa 099), | `src/components/lux/map/MapMarkerIcons.tsx` |
| terceiro e o rate limit era controlado por `setTimeout` no cliente. O cache | `src/components/lux/map/MapMarkerIcons.tsx` |
| real é a regra do banco: feature_flags só aceita escrita de administrador | `src/components/lux/monitoring/ChaosEngineeringPanel.tsx` |
| , companies(*)").eq("job_id", job.id).order("created_at", { ascending: false }).limit(1000), | `src/components/lux/monitoring/ExecucoesTab.tsx` |
| uma segunda regra de permissão que possa divergir do backend. | `src/components/lux/monitoring/QaHistoryPanel.tsx` |
| buildCsv exportado apenas para uso externo/testes. | `src/components/lux/monitoring/ResilienceReport.tsx` |
| RLS restringe SELECT/UPDATE a admins globais — para não-admins, o botão apenas | `src/components/lux/monitoring/SlaAlertSettingsCard.tsx` |
| sem permissão ou sem row | `src/components/lux/monitoring/SlaAlertSettingsCard.tsx` |
| * Limite de execuções consecutivas bloqueadas antes de tratar como alerta. */ | `src/components/lux/monitoring/SlaAutoTuneBlockedCard.tsx` |
| * Janela realmente coberta pelos dados (o limite de linhas pode cortar o início). */ | `src/components/lux/monitoring/circuitBreakerHistory.ts` |
| * true quando a idade passou do limite — job provavelmente morto. */ | `src/components/lux/monitoring/cronFreshness.ts` |
| definição, mais de 5% dos itens da fila estouram o prazo — é um alvo | `src/components/lux/monitoring/slaRiskAnalysis.ts` |
| inatingível, não uma meta ambiciosa. Isolamos a regra aqui para permitir | `src/components/lux/monitoring/slaRiskAnalysis.ts` |
| * Decide se o guia deve aparecer agora. Puro (só leitura de storage) para | `src/components/lux/onboarding/BoasVindasMembro.tsx` |
| Mesmo limite em que a barra inferior aparece (lg). | `src/components/lux/onboarding/ChecklistPrimeirosPassos.tsx` |
| * Suspender/reativar vinculo. Ausente = sem permissao de escrita. */ | `src/components/lux/organizations/MemberRow.tsx` |
| Suspenso nao acessa a organizacao: nao pode virar responsavel. | `src/components/lux/organizations/TransferRecordsDialog.tsx` |
| * Render this when the user lacks the permission instead of nothing. */ | `src/components/lux/permissions/PermissionGate.tsx` |
| * Habilita a edição (somente admin da organização). */ | `src/components/lux/permissions/PermissionsMatrix.tsx` |
| aplica `has_permission` as tabelas de negocio. Integracoes, membros e | `src/components/lux/permissions/PermissionsMatrix.tsx` |
| prometia uma permissao que o sistema nao entregava ? por isso ficam travadas | `src/components/lux/permissions/PermissionsMatrix.tsx` |
| - Mostra/edita configurações da org ativa (limite, janela, cooldown). | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| * Acesso: apenas admins (gate feito por `usePermissions` no caller). | `src/components/lux/security/OrgViolationAlertsPanel.tsx` |
| * Abrir o pedido não apaga nada: inicia o prazo legal de 30 dias e registra um | `src/components/lux/settings/AccountDeletionPanel.tsx` |
| a tela mostra apenas os 4 últimos dígitos. A entrega em si roda na edge | `src/components/lux/settings/AuditLogStreamPanel.tsx` |
| Merge: rotacionar só o token não pode apagar o client_id já gravado. | `src/components/lux/settings/CrmPanel.tsx` |
| * Antes, quem chegava sem sessão tinha permissão de leitura em 83 tabelas de | `src/components/lux/settings/ExposicaoDeVisitanteCard.tsx` |
| convites): segurava só a regra por linha. A migration tirou tudo; este cartão | `src/components/lux/settings/ExposicaoDeVisitanteCard.tsx` |
| `message_channel_save`; depois a tela mostra apenas os 4 últimos dígitos. | `src/components/lux/settings/MessageChannelsPanel.tsx` |
| controla — permissao, assinatura e remocao. | `src/components/lux/settings/PushNotificationsPanel.tsx` |
| raspagem, estágios de negócio, auditoria). É risco de LGPD e distorce | `src/components/lux/settings/RestosDeEmpresaApagadaCard.tsx` |
| (comparação sem diferenciar maiúsculas) e no máximo 20. | `src/components/lux/stakeholders/stakeholder-form-utils.ts` |
| apaga nada — inicia o prazo legal de 30 dias e espelha um pedido DSAR de | `src/hooks/useAccountDeletion.ts` |
| organização. A RLS entrega apenas as linhas das chaves do usuário logado. | `src/hooks/useApiKeys.ts` |
| * Preenchido apenas quando o disparo veio da taxa de erro 5xx. */ | `src/hooks/useApiLatencyAlertSettings.ts` |
| `new_data` e `metadata` — mesmo motor usado no arquivo exportado. Sem regra | `src/hooks/useAuditTrail.ts` |
| * Configuração global (singleton) dos alertas de disjuntor. Somente admins | `src/hooks/useCircuitBreakerAlerts.ts` |
| validacao de contrato (`_shared/contrato.ts`), devolvido quando o | `src/hooks/useCnpjEnrich.ts` |
| campo `cnpj` nem chega no tamanho minimo. Para a tela e o mesmo caso. | `src/hooks/useCnpjEnrich.ts` |
| leitura devolve apenas o que o próprio usuário pediu — não há vazamento | `src/hooks/useCnpjEnrichFailures.ts` |
| Nome da campanha de cada evento: sem isso a timeline dizia apenas "Campanha de | `src/hooks/useCompanyDetails.ts` |
| configuração de IPC, regra de IP, aparelho ou sessão disparavam a mutação | `src/hooks/useConfirmarAcao.ts` |
| * Diz se a pessoa tem conta de e-mail pronta para a automação usar. A regra é a | `src/hooks/useContaDeEnvio.ts` |
| negócio e o consentimento ainda aparecem — a gaveta não pode ficar em branco | `src/hooks/useContactTimeline.ts` |
| e-mail gravado, e é justamente a revogação que não pode passar despercebida. | `src/hooks/useContactTimeline.ts` |
| * Datas (YYYY-MM-DD) no fuso do negócio, da mais antiga para hoje. */ | `src/hooks/useDashboardSparklines.ts` |
| Auto-seed default stages. Roda no máximo uma vez por montagem e por | `src/hooks/useDeals.ts` |
| negocio na errada. | `src/hooks/useDeals.ts` |
| fire-and-forget — o salvamento do negócio não pode depender do motor. | `src/hooks/useDeals.ts` |
| Demonstracao sem login: historico de exemplo por negocio. | `src/hooks/useDeals.ts` |
| * Incrementa usage_count. Best-effort: falhar aqui nao deve travar o envio. */ | `src/hooks/useEmailTemplates.ts` |
| apenas copia. Por isso a tela é somente leitura — nada aqui escreve no | `src/hooks/useEspelhoEntidades.ts` |
| Only if not in a modal or menu (those handle Esc themselves) | `src/hooks/useKeyboardShortcuts.ts` |
| padrão não é escolha do usuário e não pode ocupar a conta antes da de outro PC. | `src/hooks/useLushaNotifPrefs.ts` |
| - SQL action must be `delete` | `src/hooks/useMembershipAuditLog.ts` |
| - `old_data` must exist with an explicit `user_id` (cascades that null | `src/hooks/useMembershipAuditLog.ts` |
| - `actor_id` must be present and equal to `old_data.user_id` (not merely | `src/hooks/useMembershipAuditLog.ts` |
| nova aba, mas nada ficava gravado: o negocio continuava "sem contato" e a | `src/hooks/useNextBestActions.ts` |
| Registrar o toque e' util, nao pode travar a abordagem: o aviso aparece | `src/hooks/useNextBestActions.ts` |
| Contagem exata: `limit(100)` travava em 100 com 193 não lidas e o | `src/hooks/useNotificationCount.ts` |
| * Lista snapshots de validação OAuth da organização ativa. | `src/hooks/useOAuthSandboxSnapshots.ts` |
| * true somente quando TODOS os serviços, inclusive o opcional linkedin, estão prontos. */ | `src/hooks/useOracleV2.ts` |
| HTTP 429 do rate-limit por organização vem com Retry-After em segundos. | `src/hooks/useOracleV2.ts` |
| e não pode esperar a janela global de 2 min (src/App.tsx:51). | `src/hooks/useOrganizations.ts` |
| A7: troca o dono da organizacao (somente o dono atual). | `src/hooks/useOrganizations.ts` |
| R1.7: exclui o workspace inteiro (somente o dono, nome exato como confirmação). | `src/hooks/useOrganizations.ts` |
| nenhum administrador voltam como erro, e a tela apenas mostra a mensagem. | `src/hooks/usePapeisGlobais.ts` |
| * A permissão vem de `public.role_permissions` (editável pelo admin). Enquanto a | `src/hooks/usePermissions.ts` |
| * `papelConhecido` existe porque esse fallback não pode valer antes de sabermos | `src/hooks/usePermissions.ts` |
| Devolve string vazia quando nao ha regra ligada (nenhum efeito). | `src/hooks/usePiiRules.ts` |
| * Hook de Rate Limit Híbrido: | `src/hooks/useRateLimit.ts` |
| GAP-5: validação de parâmetros em modo de desenvolvimento. | `src/hooks/useRateLimit.ts` |
| Check original: apenas quando ambos são finitos (evita falso positivo com Infinity) | `src/hooks/useRateLimit.ts` |
| * Verifica o rate limit no servidor via Edge Function. | `src/hooks/useRateLimit.ts` |
| identificadores distintos por IP — ver `auth-rate-limit/index.ts`. | `src/hooks/useRateLimit.ts` |
| FIX ADV-7: parseLockTs usa Number() + validação > 0 em vez de parseInt(). | `src/hooks/useRateLimit.ts` |
| Cap mantém as entradas mais recentes (mais relevantes para o rate limit). | `src/hooks/useRateLimit.ts` |
| - Semanticamente: "lock expira em 13/09/2285" (≈285 anos) — intent de "permanente" | `src/hooks/useRateLimit.ts` |
| * GAP-4: Reseta o estado de rate limit para esta chave. | `src/hooks/useRateLimit.ts` |
| SELECT/UPDATE liberados por RLS apenas para quem tem o papel global `admin`. | `src/hooks/useReaperAlertSettings.ts` |
| * Recomenda conteúdo (I8) para um negócio a partir dos templates da própria | `src/hooks/useRecommendedContent.ts` |
| de papel/permissão usam janela curta e nova busca ao focar a janela. | `src/hooks/useRolePermissions.ts` |
| grade mostrando uma permissao que o banco nao gravou. | `src/hooks/useRolePermissions.ts` |
| Desfaz a alteração otimista: a matriz não pode divergir do banco. | `src/hooks/useRolePermissions.ts` |
| tela mostra uma permissao que o banco recusou. Coberto por | `src/hooks/useRolePermissions.ts` |
| (`link_invalido`, `nota_invalida`) nao pode sair como "tente de novo", e o | `src/hooks/useSatisfaction.ts` |
| que e falha tecnica nao pode sair como "link expirado". | `src/hooks/useSatisfaction.ts` |
| `active` vem de quem chama: editar um relatorio pausado nao pode | `src/hooks/useScheduledReports.ts` |
| perfil, `get_warmup_slot` barra o envio diario acima do limite, fora da | `src/hooks/useWarmupProfile.ts` |
| * Limite do dia para um dia do ramp-up: start + incremento*(dia-1), truncado em max. */ | `src/hooks/useWarmupProfile.ts` |
| hoje. Somente leitura - quem grava o contador e `consume_warmup_slot` pela | `src/hooks/useWarmupProfile.ts` |
| `any`, modelamos apenas o contrato realmente usado pelo wrapper e a cadeia de | `src/integrations/supabase/withOrg.ts` |
| ou apenas por edge functions / admin). Ficam sob RLS específica e NÃO | `src/integrations/supabase/withOrg.ts` |
| destino deve executar assim que montar. | `src/lib/acaoDeAtalho.ts` |
| painel de chaves mostrava apenas "último uso". Este módulo transforma as | `src/lib/apiRateLimit.ts` |
| * Limite de requisições por hora da API pública. */ | `src/lib/apiRateLimit.ts` |
| * Percentual do limite já consumido (0–100, arredondado). */ | `src/lib/apiRateLimit.ts` |
| campanha uma unica vez por negocio. | `src/lib/attribution.ts` |
| * Regra preservada de `calcularAtribuicao`: toque posterior ao fechamento não | `src/lib/attribution.ts` |
| conta; negócio sem nenhum toque anterior continua em "sem atribuição". | `src/lib/attribution.ts` |
| Um canal conta uma única vez por negócio: o primeiro ou o último toque | `src/lib/attribution.ts` |
| * Ficam fora do componente porque são regras (limite de tamanho, conversão | `src/lib/audio-ligacao.ts` |
| * Mesmo limite do backend: o gateway só aceita inline até ~15 MB. */ | `src/lib/audio-ligacao.ts` |
| 1024)).toFixed(1)} MB — o limite é ${MAX_AUDIO_BYTES_UI / (1024 * 1024)} MB`, | `src/lib/audio-ligacao.ts` |
| nos dois lugares e, na falta dele, usamos um no-op — um aviso nunca deve | `src/lib/aviso.ts` |
| poder montar o snippet sem precisar de codigo. Toda a regra fica aqui e na | `src/lib/bi-embed.ts` |
| * Regra: concluida e terminal. Para redisparar, duplique a campanha -- assim o | `src/lib/campaigns.ts` |
| * Utilitários de CNPJ — normalização e validação dos dígitos verificadores. | `src/lib/cnpj.ts` |
| empresas distintas tiveram um evento (negocio criado) no mes 0, 1, 2... apos | `src/lib/cohort.ts` |
| * E101: a regra de "tem CNPJ" e a mesma da rotina de reenfileiramento — 14 | `src/lib/companyFacets.ts` |
| * Junta as fontes numa timeline única, cortada em `limite` eventos. Datas | `src/lib/companyTimeline.ts` |
| Negocio fechado: so entra quando o negocio foi ganho ou perdido de fato. Sem | `src/lib/companyTimeline.ts` |
| * O ADR-006 manda registrar erro no console apenas em desenvolvimento. Antes | `src/lib/consoleDeErro.ts` |
| * Tipo de atividade do negócio, do jeito que está gravado em `deal_activities`. */ | `src/lib/contactTimeline.ts` |
| * Diz de qual negócio é a atividade quando a pessoa participa de vários. */ | `src/lib/contactTimeline.ts` |
| antiga, cortada em `limite` eventos. | `src/lib/contactTimeline.ts` |
| Negócio aberto e fechado são linhas distintas, como na timeline da empresa: | `src/lib/contactTimeline.ts` |
| Recomendação de conteúdo por negócio (I8 da matriz enterprise). | `src/lib/contentRecommendation.ts` |
| negócio agora — e por quê. Nada é inventado: toda recomendação aponta para | `src/lib/contentRecommendation.ts` |
| * Pontua os candidatos para o negócio. Maior pontuação = mais aderente. | `src/lib/contentRecommendation.ts` |
| Devolve no máximo `limite` itens e descarta o que não pontuou nada. | `src/lib/contentRecommendation.ts` |
| visível. Manter isso fora do componente deixa a regra testável. | `src/lib/dashboard-layout.ts` |
| * Antes disso `DealsView.tsx:70-74` movia o negócio de qualquer etapa para | `src/lib/deal-stages.ts` |
| qualquer outra: um negócio ganho voltava para "contato inicial" e inflava a | `src/lib/deal-stages.ts` |
| * O banco repete a mesma regra (migration da etapa 106) porque a API pública e | `src/lib/deal-stages.ts` |
| * Diz se mover o negócio de `fromId` para `toId` é permitido. | `src/lib/deal-stages.ts` |
| * Reabrir um negócio fechado é bloqueado de propósito: `closed_at` (etapa 100) | `src/lib/deal-stages.ts` |
| o caminho é criar um novo negócio ou usar o fluxo dedicado quando existir. | `src/lib/deal-stages.ts` |
| // `LeadScoreModelPanel` e o historico do negocio dependiam de organizacao ativa | `src/lib/demoDealModelo.ts` |
| * A view deve trocar o conteúdo pelo aviso de demonstração? */ | `src/lib/demoViews.ts` |
| prazo legal. O atraso e calculado aqui a partir de `due_at`, que ja vem no | `src/lib/dsar.ts` |
| oferece). O calculo do prazo em si, no banco, nao foi tocado. | `src/lib/dsar.ts` |
| * Causa provável, em linguagem de negócio. */ | `src/lib/enrichFailureMessages.ts` |
| * Momento do compromisso (o vencimento da tarefa). */ | `src/lib/ical.ts` |
| * Esta função traduz APENAS o que reconhece. Texto que não casa com nenhum | `src/lib/mensagensDeErro.ts` |
| 20261202082000) e a regra de bloqueio é esta função pura. A política entra | `src/lib/mfa-policy.ts` |
| `webhook_deliveries.error_message`. O dono do negócio não lê código: aqui o | `src/lib/motivoDeEntregaDeWebhook.ts` |
| Também limpa o banner. Se a tabela não tiver mapeamento, apenas | `src/lib/orgErrorHandler.ts` |
| pistas concretas do que o usuário deve fazer. | `src/lib/orgErrorHandler.ts` |
| `authenticated` — e não deve ter, porque auditoria escrita pelo | `src/lib/orgErrorHandler.ts` |
| - manager : runs the operation — full business data (incl. delete), no workspace administration | `src/lib/permissions.ts` |
| - sdr     : day-to-day operator — can create/edit business data, cannot delete or manage workspace | `src/lib/permissions.ts` |
| Manager opera os dados de negocio por completo (inclusive excluir), mas nao | `src/lib/permissions.ts` |
| permissao/assinatura. A gravacao em `push_subscriptions` e feita pelo hook | `src/lib/push-notifications.ts` |
| usuario recusou a permissao | `src/lib/push-notifications.ts` |
| * Estado atual do push neste aparelho (sem pedir permissao). */ | `src/lib/push-notifications.ts` |
| * Pede permissao, assina e devolve o que precisa ser gravado. Precisa ser | `src/lib/push-notifications.ts` |
| * Regra de ouro: auditoria não pode impedir o trabalho. Se o registro falhar | `src/lib/registroDeExportacao.ts` |
| - no maximo 5 envios por carregamento e 1 por segundo, para erro em laco; | `src/lib/reportarErro.ts` |
| Aqui ficam apenas transformações determinísticas — nada de I/O — para que | `src/lib/sourceQualityReport.ts` |
| * Proximo vencimento de uma tarefa recorrente a partir da data de referencia. | `src/lib/ta[REDACTED].ts` |
| Enter ou Espaço. O Espaço não pode rolar a página. | `src/lib/tecladoDeBotao.ts` |
| O cartão do negócio vive dentro de um arrastável: o teclado não deve | `src/lib/tecladoDeBotao.ts` |
| * Compara apenas origem, ignorando caixa e barra final. */ | `src/lib/tracingBrowser.ts` |
| * A-021: a trava de tentativas (`auth-rate-limit`) é chamada pela tela, então um | `src/lib/turnstile.ts` |
| * Validacao das variaveis de ambiente exigidas na inicializacao do site. | `src/lib/validarEnv.ts` |
| * Valida apenas a PRESENCA, nunca o conteudo: o ambiente de teste usa valores | `src/lib/validarEnv.ts` |
| A regra de autorização mora no banco (`public.pode_ver_registro`); aqui ficam | `src/lib/visibility.ts` |
| * Gerador mínimo de XLSX (Office Open XML) sem dependência externa. | `src/lib/xlsx.ts` |
| com `setTimeout` para respeitar o limite de 1 req/s. | `src/lib/api/gmaps.ts` |
| A regra mora em `@/lib/workflows/agenda`. | `src/lib/api/workflows.ts` |
| gatilho correspondente passam a rodar. Deve ser "fire and forget": a ação | `src/lib/api/workflows.ts` |
| que gerou o evento não pode falhar porque o disparo falhou. | `src/lib/api/workflows.ts` |
| * Item mínimo do histórico de alertas necessário para as agregações. */ | `src/lib/dlq/aggregations.ts` |
| * Ponto mínimo de tendência necessário para o comparativo período-a-período. */ | `src/lib/dlq/aggregations.ts` |
| janela; usamos isso — em vez de um limite absoluto — para que a detecção se | `src/lib/dlq/aggregations.ts` |
| * zScore mínimo para um ponto ser considerado pico. Default 1.5. */ | `src/lib/dlq/aggregations.ts` |
| * Registro de log mínimo necessário para correlação temporal. */ | `src/lib/dlq/aggregations.ts` |
| nem estado global. Logs são ordenados por proximidade ao pico e apenas picos | `src/lib/dlq/aggregations.ts` |
| (`supabase/functions/_shared/contrato.ts`); sem isto a falha de validacao | `src/lib/dlq/classify.ts` |
| caminho relativo. NÃO adicionar deps externas aqui — deve permanecer puro. | `src/lib/lusha/departmentMap.data.ts` |
| Business Development | `src/lib/lusha/departmentMap.data.ts` |
| enriquecimento e presença digital. RLS garante que apenas empresas da | `src/lib/mcp/tools/get-company.ts` |
| e poucas tentativas — caso contrário toda retentativa já estoura o prazo e só | `src/lib/resilience/autotune.ts` |
| tentativas, elevando a taxa de sucesso sem violar o prazo. | `src/lib/resilience/autotune.ts` |
| * Limite inferior inclusivo (s). */ | `src/lib/resilience/autotune.ts` |
| * Limite superior exclusivo (s); Infinity para a última faixa. */ | `src/lib/resilience/autotune.ts` |
| 100).toFixed(0)}% de trabalho recuperável perdido em dead-letter (limite ${(thresholds.maxDlqRate * 100).toFixed(0)}%).`; | `src/lib/resilience/report.ts` |
| Nunca é crítico; no máximo warning. SLA < backoff mínimo é config. | `src/lib/resilience/report.ts` |
| SLA mínimo elevado de 30s → 120s: 30s é menor que o próprio backoff base | `src/lib/resilience/scenarios.ts` |
| * Máximo de deferrals (esperas por recuperação do provedor) antes de | `src/lib/resilience/simulator.ts` |
| espelha `defer_scrape_task` no banco: a tarefa apenas aguarda o provedor. | `src/lib/resilience/simulator.ts` |
| usarem a mesma regra que o motor aplica em `supabase/functions/workflow-engine/agenda.ts`. | `src/lib/workflows/agenda.ts` |
| AutoTopProgressBar está no App.tsx para escopo global, o local trata apenas navegação suave se necessário */} | `src/pages/Index.tsx` |
| apenas os três métodos usados, sem depender de tipos ainda não publicados. | `src/pages/OAuthConsent.tsx` |
| nao pode mostrar nome de tabela nem de coluna. | `src/pages/SurveyResponse.tsx` |
| administradas — o escopo que a rota deve aplicar nas consultas que rodam com | `supabase/functions/_shared/acesso-cron-ou-admin.ts` |
| Logic-a pura de decisao de rate-limit da public-api, extraida para teste | `supabase/functions/_shared/api-rate-limit.ts` |
| - profile: business account + creator account (sem publicPhone/publicEmail). | `supabase/functions/_shared/apify-fixtures.ts` |
| Contato (profile + posts quando business account) | `supabase/functions/_shared/apify-fixtures.ts` |
| Localização/negócio (profile) | `supabase/functions/_shared/apify-fixtures.ts` |
| Business account completo (contato exposto) | `supabase/functions/_shared/apify-fixtures.ts` |
| Creator sem publicEmail/phone — normalizador deve extrair da bio | `supabase/functions/_shared/apify-fixtures.ts` |
| - "actor_run_failed"  → startActorRun retorna run FAILED (worker deve reagir) | `supabase/functions/_shared/apify-gateway.ts` |
| * Antes era `payload.data as ApifyRun`: conversão de tipo, não validação. Se o | `supabase/functions/_shared/apify-gateway.ts` |
| In mock mode dispatches by actorId → static fixture. `limit` is honored. | `supabase/functions/_shared/apify-gateway.ts` |
| Cache agressivo + controle de rate limit para as chamadas ao Apollo. | `supabase/functions/_shared/apollo-cache.ts` |
| * Resposta vazia expira mais rápido: a empresa pode ganhar contatos. */ | `supabase/functions/_shared/apollo-cache.ts` |
| * Cooldown curto para 429 — é cota de janela, não falta de permissão. */ | `supabase/functions/_shared/apollo-cache.ts` |
| * Cliente mínimo (structural typing) — evita import cruzado do supabase-js. */ | `supabase/functions/_shared/apollo-cache.ts` |
| * Grava o cache. Nunca lança: falha de gravação não pode quebrar a busca. */ | `supabase/functions/_shared/apollo-cache.ts` |
| // Usado APENAS como fallback de identificação quando a Lusha devolve zero | `supabase/functions/_shared/apollo-client.ts` |
| • Timeout explícito: uma busca não pode ficar pendurada no Apollo. | `supabase/functions/_shared/apollo-client.ts` |
| * true quando o fallback deve ser desligado nesta execução (401/403) */ | `supabase/functions/_shared/apollo-client.ts` |
| runner nao envia corpo vazio, apenas registra "sem novidade"). | `supabase/functions/_shared/audit-stream-format.ts` |
| Cache local por-isolate SOMENTE do fast-path (state === "closed"). | `supabase/functions/_shared/circuit-breaker.ts` |
| Invalidar cache imediatamente: qualquer falha deve forçar próxima | `supabase/functions/_shared/circuit-breaker.ts` |
| cada uma a sua chamada ao CNPJá, com o mesmo prazo e o mesmo cabeçalho -- e, | `supabase/functions/_shared/cnpja-client.ts` |
| • prazo, com aborto explícito; | `supabase/functions/_shared/cnpja-client.ts` |
| • Sem chave, a base é a aberta (open.cnpja.com) -- mesmo limite, menos dados. | `supabase/functions/_shared/cnpja-client.ts` |
| • Prazo estourado vira `transient: true`: a fila tenta de novo. | `supabase/functions/_shared/cnpja-client.ts` |
| * Códigos que valem nova tentativa: limite de uso ou falha do lado do CNPJá. */ | `supabase/functions/_shared/cnpja-client.ts` |
| * false quando nem chegamos a falar com o CNPJá (prazo/rede). */ | `supabase/functions/_shared/cnpja-client.ts` |
| * true quando o chamador deve enfileirar/retentar em vez de desistir. */ | `supabase/functions/_shared/cnpja-client.ts` |
| * Consulta um CNPJ. Nunca lança: prazo e falha de rede viram | `supabase/functions/_shared/cnpja-client.ts` |
| * Etapas 118 e 119 (G20-1): validacao de empresa no lado do servidor. | `supabase/functions/_shared/company-validation.ts` |
| function roda em Deno e nao importa de `src/`. Se a regra mudar, mude nos dois. | `supabase/functions/_shared/company-validation.ts` |
| * contrato-compat.ts — erro de validação em dois contratos ao mesmo tempo. | `supabase/functions/_shared/contrato-compat.ts` |
| * Resposta de validação na versão pedida. | `supabase/functions/_shared/contrato-compat.ts` |
| * Resposta da `v1` quando o JSON é ilegível, se diferente da de validação. | `supabase/functions/_shared/contrato-compat.ts` |
| Contrato de entrada das edge functions: validação de corpo e o formato único | `supabase/functions/_shared/contrato.ts` |
| erro em `{ error, code, correlation_id }`, mas a falha de VALIDAÇÃO ficou de | `supabase/functions/_shared/contrato.ts` |
| // Aqui a falha de validação tem um formato só, com a lista de campos: | `supabase/functions/_shared/contrato.ts` |
| * Código estável do erro de validação. Não muda. */ | `supabase/functions/_shared/contrato.ts` |
| * Status das falhas de validação de schema. */ | `supabase/functions/_shared/contrato.ts` |
| * Fora do mínimo/máximo (tamanho de texto, tamanho de lista, faixa numérica). */ | `supabase/functions/_shared/contrato.ts` |
| * Reprovou numa regra própria do schema (refine/custom). */ | `supabase/functions/_shared/contrato.ts` |
| * Erro de validação na forma mínima: só a lista de issues. */ | `supabase/functions/_shared/contrato.ts` |
| Mínimo 1 em texto ou lista é "não pode ser vazio" — a falha mais comum | `supabase/functions/_shared/contrato.ts` |
| * E503: requisição que falhou. Quando vem, a falha de validação também cai no | `supabase/functions/_shared/contrato.ts` |
| * Mesma validação, para quem já tem o valor (query string, corpo já lido). */ | `supabase/functions/_shared/contrato.ts` |
| * Limite do inline de áudio do gateway (base64 infla ~33% sobre os bytes). */ | `supabase/functions/_shared/conversation-intel-core.ts` |
| 1024)).toFixed(1)} MB (limite ${MAX_AUDIO_BYTES / (1024 * 1024)} MB)`, | `supabase/functions/_shared/conversation-intel-core.ts` |
| … +386 linhas — lista completa em `context.json` | |
