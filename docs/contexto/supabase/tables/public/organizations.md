# public.organizations

> Workspace (empresa cliente) que separa todos os dados do produto; guarda dono, apelido na URL, exigencia de MFA, bloqueio por IP e enriquecimento automatico por CNPJ.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `name` | `text` | não |  |  |  |
| 3 | `slug` | `text` | não |  |  |  |
| 4 | `owner_id` | `uuid` | não |  |  |  |
| 5 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `ip_allowlist_enabled` | `boolean` | não | `false` |  | Quando true, apenas IPs em ip_allowlist (ou de orgs sem regra) acessam dados. Default false. |
| 8 | `last_known_ip` | `text` | sim |  |  | Ultimo IP visto na organizacao (compatibilidade). Dado pessoal: `authenticated` nao tem SELECT nesta coluna (A-159). |
| 9 | `scim_token_hash` | `text` | sim |  |  | SHA-256 do bearer token SCIM da org; comparado pelo edge function scim |
| 10 | `mfa_required` | `boolean` | não | `false` |  | H3: organizacao exige segundo fator (TOTP) de todos os membros. Entra desligada; liga/desliga por set_org_mfa_required(). |
| 11 | `cnpj_auto_enrich_enabled` | `boolean` | não | `true` |  | A-114: organizacao consulta o CNPJa automaticamente ao digitar um CNPJ valido. Entra ligada; liga/desliga por set_org_cnpj_auto_enrich(). |
| 12 | `plan_id` | `uuid` | sim |  |  | Plano vigente da organizacao (G4). NULL = teto padrao de 600 req/h. |
| 13 | `api_rate_limit_override` | `integer` | sim |  |  | Teto negociado a mao, em req/h. Quando preenchido vence o plano. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| organizations_api_rate_limit_override_check | CHECK | `CHECK (api_rate_limit_override IS NULL OR api_rate_limit_override > 0)` |  |  | sim |
| organizations_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| organizations_plan_id_fkey | FOREIGN KEY | `FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| organizations_slug_key | UNIQUE | `UNIQUE (slug)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.agent_chat_messages | agent_chat_messages_organization_id_fkey | organization_id | CASCADE |
| public.api_keys | api_keys_organization_id_fkey | organization_id | RESTRICT |
| public.api_latency_alert_history | api_latency_alert_history_organization_id_fkey | organization_id | CASCADE |
| public.api_latency_alert_settings | api_latency_alert_settings_organization_id_fkey | organization_id | CASCADE |
| public.api_latency_snapshots | api_latency_snapshots_organization_id_fkey | organization_id | CASCADE |
| public.api_org_rate_limits | api_org_rate_limits_organization_id_fkey | organization_id | CASCADE |
| public.api_request_logs | api_request_logs_organization_id_fkey | organization_id | CASCADE |
| public.audit_log_stream_deliveries | audit_log_stream_deliveries_organization_id_fkey | organization_id | CASCADE |
| public.audit_log_streams | audit_log_streams_organization_id_fkey | organization_id | CASCADE |
| public.audit_logs | audit_logs_organization_id_fkey | organization_id | RESTRICT |
| public.automation_alerts | automation_alerts_organization_id_fkey | organization_id | CASCADE |
| public.automation_execution_logs | automation_execution_logs_organization_id_fkey | organization_id | CASCADE |
| public.automation_steps | automation_steps_organization_id_fkey | organization_id | CASCADE |
| public.bi_embed_tokens | bi_embed_tokens_organization_id_fkey | organization_id | CASCADE |
| public.bulk_imports | bulk_imports_organization_id_fkey | organization_id | CASCADE |
| public.campaign_events | campaign_events_organization_id_fkey | organization_id | CASCADE |
| public.campaign_meetings | campaign_meetings_organization_id_fkey | organization_id | CASCADE |
| public.campaign_messages | campaign_messages_organization_id_fkey | organization_id | CASCADE |
| public.campaign_recipients | campaign_recipients_organization_id_fkey | organization_id | CASCADE |
| public.campaign_replies | campaign_replies_organization_id_fkey | organization_id | CASCADE |
| public.campaign_warmup_state | campaign_warmup_state_organization_id_fkey | organization_id | CASCADE |
| public.campaigns | campaigns_organization_id_fkey | organization_id | RESTRICT |
| public.client_error_reports | client_error_reports_organization_id_fkey | organization_id | SET NULL |
| public.companies | companies_organization_id_fkey | organization_id | RESTRICT |
| public.company_lifecycle_history | company_lifecycle_history_organization_id_fkey | organization_id | CASCADE |
| public.company_reviews | company_reviews_organization_id_fkey | organization_id | CASCADE |
| public.company_score_history | company_score_history_organization_id_fkey | organization_id | CASCADE |
| public.consent_records | consent_records_organization_id_fkey | organization_id | CASCADE |
| public.dashboard_layouts | dashboard_layouts_organization_id_fkey | organization_id | CASCADE |
| public.data_subject_requests | data_subject_requests_organization_id_fkey | organization_id | CASCADE |
| public.deal_activities | deal_activities_organization_id_fkey | organization_id | CASCADE |
| public.deal_lost_reasons | deal_lost_reasons_organization_id_fkey | organization_id | CASCADE |
| public.deal_predictions | deal_predictions_organization_id_fkey | organization_id | CASCADE |
| public.deal_stages | deal_stages_organization_id_fkey | organization_id | RESTRICT |
| public.deal_tasks | deal_tasks_organization_id_fkey | organization_id | CASCADE |
| public.deals | deals_organization_id_fkey | organization_id | RESTRICT |
| public.dlq_alert_history | dlq_alert_history_organization_id_fkey | organization_id | CASCADE |
| public.dlq_alert_settings | dlq_alert_settings_organization_id_fkey | organization_id | CASCADE |
| public.dlq_health_snapshots | dlq_health_snapshots_organization_id_fkey | organization_id | CASCADE |
| public.email_accounts | email_accounts_organization_id_fkey | organization_id | RESTRICT |
| public.email_suppressions | email_suppressions_organization_id_fkey | organization_id | CASCADE |
| public.email_sync_log | email_sync_log_organization_id_fkey | organization_id | CASCADE |
| public.email_templates | email_templates_organization_id_fkey | organization_id | CASCADE |
| public.enrichment_provider_pricing | enrichment_provider_pricing_organization_id_fkey | organization_id | CASCADE |
| public.enrichment_provider_runs | enrichment_provider_runs_organization_id_fkey | organization_id | CASCADE |
| public.feature_flags | feature_flags_organization_id_fkey | organization_id | RESTRICT |
| public.incidents | incidents_organization_id_fkey | organization_id | CASCADE |
| public.instagram_scrape_dead_letter | instagram_scrape_dead_letter_organization_id_fkey | organization_id | CASCADE |
| public.instagram_scrape_queue | instagram_scrape_queue_organization_id_fkey | organization_id | CASCADE |
| public.instagram_scrape_results | instagram_scrape_results_organization_id_fkey | organization_id | CASCADE |
| public.intent_signals | intent_signals_organization_id_fkey | organization_id | CASCADE |
| public.ip_allowlist | ip_allowlist_organization_id_fkey | organization_id | CASCADE |
| public.ipc_config | ipc_config_organization_id_fkey | organization_id | RESTRICT |
| public.job_exports | job_exports_organization_id_fkey | organization_id | CASCADE |
| public.lead_score_models | lead_score_models_organization_id_fkey | organization_id | CASCADE |
| public.lead_scores | lead_scores_organization_id_fkey | organization_id | CASCADE |
| public.lusha_contacts | lusha_contacts_organization_id_fkey | organization_id | RESTRICT |
| public.lusha_credit_usage_log | lusha_credit_usage_log_organization_id_fkey | organization_id | CASCADE |
| public.lusha_dm_search_history | lusha_dm_search_history_organization_id_fkey | organization_id | CASCADE |
| public.lusha_search_sessions | lusha_search_sessions_organization_id_fkey | organization_id | CASCADE |
| public.message_channels | message_channels_organization_id_fkey | organization_id | CASCADE |
| public.message_logs | message_logs_organization_id_fkey | organization_id | CASCADE |
| public.next_best_actions | next_best_actions_organization_id_fkey | organization_id | CASCADE |
| public.notifications | notifications_organization_id_fkey | organization_id | CASCADE |
| public.oauth_sandbox_snapshots | oauth_sandbox_snapshots_organization_id_fkey | organization_id | CASCADE |
| public.oauth_state_nonces | oauth_state_nonces_organization_id_fkey | organization_id | CASCADE |
| public.oracle_rate_limits | oracle_rate_limits_organization_id_fkey | organization_id | CASCADE |
| public.org_credit_budgets | org_credit_budgets_organization_id_fkey | organization_id | CASCADE |
| public.org_integrations | org_integrations_organization_id_fkey | organization_id | CASCADE |
| public.org_proxies | org_proxies_organization_id_fkey | organization_id | CASCADE |
| public.org_retry_policies | org_retry_policies_organization_id_fkey | organization_id | CASCADE |
| public.org_scrape_rate_limits | org_scrape_rate_limits_organization_id_fkey | organization_id | CASCADE |
| public.org_violation_alert_settings | org_violation_alert_settings_organization_id_fkey | organization_id | CASCADE |
| public.org_violation_alerts | org_violation_alerts_organization_id_fkey | organization_id | CASCADE |
| public.organization_invites | organization_invites_organization_id_fkey | organization_id | CASCADE |
| public.organization_members | organization_members_organization_id_fkey | organization_id | CASCADE |
| public.pii_redaction_rules | pii_redaction_rules_organization_id_fkey | organization_id | CASCADE |
| public.places_api_usage | places_api_usage_organization_id_fkey | organization_id | CASCADE |
| public.push_subscriptions | push_subscriptions_organization_id_fkey | organization_id | CASCADE |
| public.retry_policy_advisories | retry_policy_advisories_organization_id_fkey | organization_id | CASCADE |
| public.role_permissions | role_permissions_organization_id_fkey | organization_id | CASCADE |
| public.sales_goals | sales_goals_organization_id_fkey | organization_id | CASCADE |
| public.satisfaction_responses | satisfaction_responses_organization_id_fkey | organization_id | CASCADE |
| public.satisfaction_surveys | satisfaction_surveys_organization_id_fkey | organization_id | CASCADE |
| public.scheduled_reports | scheduled_reports_organization_id_fkey | organization_id | CASCADE |
| public.scrape_dead_letter | scrape_dead_letter_organization_id_fkey | organization_id | CASCADE |
| public.scrape_jobs | scrape_jobs_organization_id_fkey | organization_id | CASCADE |
| public.scrape_queue | scrape_queue_organization_id_fkey | organization_id | CASCADE |
| public.scrape_results | scrape_results_organization_id_fkey | organization_id | CASCADE |
| public.stakeholders | stakeholders_organization_id_fkey | organization_id | RESTRICT |
| public.team_members | team_members_organization_id_fkey | organization_id | CASCADE |
| public.teams | teams_organization_id_fkey | organization_id | CASCADE |
| public.warmup_profiles | warmup_profiles_organization_id_fkey | organization_id | CASCADE |
| public.web_scrape_dead_letter | web_scrape_dead_letter_organization_id_fkey | organization_id | CASCADE |
| public.web_scrape_queue | web_scrape_queue_organization_id_fkey | organization_id | CASCADE |
| public.web_scrape_results | web_scrape_results_organization_id_fkey | organization_id | CASCADE |
| public.webhook_deliveries | webhook_deliveries_organization_id_fkey | organization_id | CASCADE |
| public.webhooks | webhooks_organization_id_fkey | organization_id | RESTRICT |
| public.workflow_run_events | workflow_run_events_organization_id_fkey | organization_id | CASCADE |
| public.workflow_runs | workflow_runs_organization_id_fkey | organization_id | CASCADE |
| public.workflows | workflows_organization_id_fkey | organization_id | RESTRICT |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_organizations_plan_id | btree | plan_id | não | sim |  | `CREATE INDEX idx_organizations_plan_id ON public.organizations USING btree (plan_id)` |
| organizations_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX organizations_pkey ON public.organizations USING btree (id)` |
| organizations_slug_key | btree | slug | sim | sim |  | `CREATE UNIQUE INDEX organizations_slug_key ON public.organizations USING btree (slug)` |


## Policies (RLS)

### `Admins can update organizations`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK | `(has_org_role(id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `Authenticated users can create organizations`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(owner_id = auth.uid())` |

### `Members can view their organizations`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(id, auth.uid()) OR (owner_id = auth.uid()))` |
| WITH CHECK |  |

### `Owner can delete organization`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((owner_id = auth.uid()) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| on_organization_created | AFTER | INSERT | ROW | enabled | public.handle_new_organization |
| trg_audit_organizations | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_organizations_dono_so_pela_rotina | BEFORE | UPDATE | ROW | enabled | public.guard_dono_da_organizacao |
| trg_seed_role_permissions | AFTER | INSERT | ROW | enabled | public.seed_role_permissions |
| update_organizations_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
