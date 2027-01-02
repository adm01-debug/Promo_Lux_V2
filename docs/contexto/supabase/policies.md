# Policies (RLS)


Visão consolidada (inclui `storage.objects` e `realtime.messages`); detalhes por tabela em `tables/`.

| tabela | policy | cmd | tipo | roles | USING | WITH CHECK |
|---|---|---|---|---|---|---|
| public.account_deletion_requests | adr_select_own | SELECT | PERMISSIVE | authenticated | `((user_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role))` |  |
| public.account_deletion_requests | adr_service_role | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.agent_chat_messages | Users can delete own messages | DELETE | PERMISSIVE | authenticated | `(user_id = auth.uid())` |  |
| public.agent_chat_messages | Users can insert own messages | INSERT | PERMISSIVE | authenticated |  | `(user_id = auth.uid())` |
| public.agent_chat_messages | Users can read own messages | SELECT | PERMISSIVE | authenticated | `(user_id = auth.uid())` |  |
| public.api_keys | Admins delete api_keys | DELETE | PERMISSIVE | authenticated | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |  |
| public.api_keys | Admins insert api_keys | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.api_keys | Admins update api_keys | UPDATE | PERMISSIVE | authenticated | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.api_keys | Admins view api_keys | SELECT | PERMISSIVE | authenticated | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (deleted_at IS NULL))` |  |
| public.api_keys | Quem pode excluir enxerga a lixeira de api_keys | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |  |
| public.api_keys | Service manage api_keys | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.api_latency_alert_history | Membros veem histórico de alerta de latência | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.api_latency_alert_settings | Admins atualizam config de alerta de latência | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.api_latency_alert_settings | Admins inserem config de alerta de latência | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.api_latency_alert_settings | Admins removem config de alerta de latência | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.api_latency_alert_settings | Membros veem config de alerta de latência | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.api_latency_alert_settings | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.api_latency_alert_settings | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.api_latency_alert_settings | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.api_latency_snapshots | Membros veem snapshots de latência da sua organização | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.api_org_rate_limits | service_role_full_api_org_rate_limits | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.api_rate_limits | service_role_full_api_rate_limits | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.api_rate_limits | users_view_own_api_rate_limits | SELECT | PERMISSIVE | authenticated | `(EXISTS ( SELECT 1    FROM api_keys k   WHERE ((k.id = api_rate_limits.api_key_id) AND (k.user_id = auth.uid()))))` |  |
| public.api_request_logs | Admins view org api_request_logs | SELECT | PERMISSIVE | public | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND has_permission(organization_id, auth.uid(), 'integrations'::text, 'view'::text))` |  |
| public.api_request_logs | Service manage api_request_logs | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.apollo_rate_state | apollo_rate_service_all | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.apollo_search_cache | apollo_cache_service_all | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.arquivo_de_comandos | arquivo_de_comandos_leitura_servico | SELECT | PERMISSIVE | service_role | `true` |  |
| public.arquivo_de_linhas | arquivo_de_linhas_leitura_servico | SELECT | PERMISSIVE | service_role | `true` |  |
| public.audit_log_stream_deliveries | Admins view audit stream deliveries | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.audit_log_streams | Admins view audit streams | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.audit_logs | Actor view own orgless audit logs | SELECT | PERMISSIVE | authenticated | `((organization_id IS NULL) AND (actor_id = ( SELECT auth.uid() AS uid)))` |  |
| public.audit_logs | Admins view audit logs | SELECT | PERMISSIVE | public | `((organization_id IS NOT NULL) AND has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND has_permission(organization_id, ( SELECT auth.uid() AS uid), 'audit_logs'::text, 'view'::text))` |  |
| public.audit_logs | Admins view org audit logs | SELECT | PERMISSIVE | public | `((organization_id IS NOT NULL) AND has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND has_permission(organization_id, ( SELECT auth.uid() AS uid), 'audit_logs'::text, 'view'::text))` |  |
| public.audit_logs | Service can manage audit logs | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.auth_rate_limits | Servico interno apenas | ALL | PERMISSIVE | public | `false` | `false` |
| public.automation_alerts | Users can manage their own alerts | ALL | PERMISSIVE | public | `(auth.uid() = user_id)` |  |
| public.automation_execution_logs | Admins removem logs de automacao escopado por organizacao | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.automation_execution_logs | Membros registram logs na sua organização | INSERT | PERMISSIVE | authenticated |  | `is_org_member(organization_id, auth.uid())` |
| public.automation_execution_logs | Membros veem logs de automação da sua organização | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.automation_steps | Matriz permite apagar automation_steps | DELETE | PERMISSIVE | authenticated | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'workflows'::text, 'delete'::text)` |  |
| public.automation_steps | Matriz permite atualizar automation_steps | UPDATE | PERMISSIVE | authenticated | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'workflows'::text, 'update'::text)` | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'workflows'::text, 'update'::text)` |
| public.automation_steps | Matriz permite inserir automation_steps | INSERT | PERMISSIVE | authenticated |  | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'workflows'::text, 'create'::text)` |
| public.automation_steps | Users can view their organization's automation steps | SELECT | PERMISSIVE | public | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |  |
| public.bi_embed_tokens | bi_embed_tokens_admin_delete | DELETE | PERMISSIVE | authenticated | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |  |
| public.bi_embed_tokens | bi_embed_tokens_admin_insert | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND (created_by = ( SELECT auth.uid() AS uid)) AND aal2_quando_mfa_obrigatorio())` |
| public.bi_embed_tokens | bi_embed_tokens_admin_select | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.bi_embed_tokens | bi_embed_tokens_admin_update | UPDATE | PERMISSIVE | authenticated | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.bulk_imports | Service manage bulk_imports | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.bulk_imports | Users insert own bulk_imports | INSERT | PERMISSIVE | authenticated |  | `(user_id = auth.uid())` |
| public.bulk_imports | Users view own bulk_imports | SELECT | PERMISSIVE | authenticated | `(user_id = auth.uid())` |  |
| public.campaign_events | Org members view events | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.campaign_meetings | Membros leem reunioes de campanha | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.campaign_messages | Admin delete messages | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.campaign_messages | Org members view messages | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.campaign_messages | SDR+ insert messages | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.campaign_recipients | Admin delete recipients | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.campaign_recipients | Org members view recipients | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.campaign_recipients | SDR+ insert recipients | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.campaign_recipients | SDR+ update recipients | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.campaign_replies | Org members view replies | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.campaign_warmup_state | Members view campaign_warmup_state | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.campaign_warmup_state | Service manage campaign_warmup_state | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.campaigns | Matriz permite apagar campaigns | DELETE | PERMISSIVE | authenticated | `has_permission(organization_id, auth.uid(), 'campaigns'::text, 'delete'::text)` |  |
| public.campaigns | Matriz permite atualizar campaigns | UPDATE | PERMISSIVE | authenticated | `has_permission(organization_id, auth.uid(), 'campaigns'::text, 'update'::text)` | `(has_permission(organization_id, auth.uid(), 'campaigns'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, auth.uid(), 'campaigns'::text, 'delete'::text)))` |
| public.campaigns | Matriz permite inserir campaigns | INSERT | PERMISSIVE | authenticated |  | `has_permission(organization_id, auth.uid(), 'campaigns'::text, 'create'::text)` |
| public.campaigns | Members view campaigns | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NULL) AND is_org_member(organization_id, auth.uid()) AND pode_ver_registro(visibility, user_id, organization_id))` |  |
| public.campaigns | Quem pode excluir enxerga a lixeira de campaigns | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NOT NULL) AND (has_permission(organization_id, auth.uid(), 'campaigns'::text, 'delete'::text) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |  |
| public.campaigns | Service can manage campaigns | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.changelog_entries | Authenticated view changelog | SELECT | PERMISSIVE | authenticated | `true` |  |
| public.changelog_entries | Service manage changelog | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.circuit_breaker_alert_history | Admins leem histórico | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.circuit_breaker_alert_history | Service role gerencia histórico | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.circuit_breaker_alert_settings | Admins alteram settings | ALL | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` | `has_role(auth.uid(), 'admin'::app_role)` |
| public.circuit_breaker_alert_settings | Service role gerencia settings | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.circuit_breaker_alert_settings | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.circuit_breaker_alert_settings | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.circuit_breaker_alert_settings | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.circuit_breaker_snapshots | Service role gerencia snapshots | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.circuit_breaker_snapshots | circuit_breaker_snapshots_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.circuit_breakers | Circuit breakers are viewable by authenticated users | SELECT | PERMISSIVE | public | `(auth.role() = 'authenticated'::text)` |  |
| public.client_error_reports | Servico interno apenas | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.cnpj_enrich_queue | cnpj_queue_insert_own | INSERT | PERMISSIVE | authenticated |  | `(requested_by = auth.uid())` |
| public.cnpj_enrich_queue | cnpj_queue_read_own | SELECT | PERMISSIVE | authenticated | `(requested_by = auth.uid())` |  |
| public.companies | Matriz permite apagar companies | DELETE | PERMISSIVE | authenticated | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'delete'::text)` |  |
| public.companies | Matriz permite atualizar companies | UPDATE | PERMISSIVE | authenticated | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'update'::text)` | `(has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'delete'::text)))` |
| public.companies | Matriz permite inserir companies | INSERT | PERMISSIVE | authenticated |  | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'create'::text)` |
| public.companies | Members view companies | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NULL) AND is_org_member(organization_id, ( SELECT auth.uid() AS uid)) AND pode_ver_registro(visibility, user_id, organization_id))` |  |
| public.companies | Quem pode excluir enxerga a lixeira de companies | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NOT NULL) AND (has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'delete'::text) OR has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role)))` |  |
| public.companies | Service can manage companies | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.company_lifecycle_history | Membros leem historico de ciclo de vida | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.company_reviews | org members delete company_reviews | DELETE | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.company_reviews | org members read company_reviews | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.company_reviews | org members update company_reviews | UPDATE | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` | `is_org_member(organization_id, auth.uid())` |
| public.company_reviews | org members write company_reviews | INSERT | PERMISSIVE | authenticated |  | `is_org_member(organization_id, auth.uid())` |
| public.company_score_history | Membros veem historico de nota da propria org | SELECT | PERMISSIVE | authenticated | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'viewer'::app_role))` |  |
| public.company_score_history | Service role grava historico de nota | INSERT | PERMISSIVE | service_role |  | `true` |
| public.consent_records | Managers record consent | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, auth.uid(), 'manager'::app_role) AND (created_by = auth.uid()))` |
| public.consent_records | Members view consent records | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.consent_records | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.consent_records | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.consent_records | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.dashboard_layouts | Service manage dashboard_layouts | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.dashboard_layouts | Users delete own dashboard_layouts | DELETE | PERMISSIVE | authenticated | `(user_id = auth.uid())` |  |
| public.dashboard_layouts | Users insert own dashboard_layouts | INSERT | PERMISSIVE | authenticated |  | `((user_id = auth.uid()) AND ((organization_id IS NULL) OR is_org_member(organization_id, auth.uid())))` |
| public.dashboard_layouts | Users update own dashboard_layouts | UPDATE | PERMISSIVE | authenticated | `(user_id = auth.uid())` | `((user_id = auth.uid()) AND ((organization_id IS NULL) OR is_org_member(organization_id, auth.uid())))` |
| public.dashboard_layouts | Users view own dashboard_layouts | SELECT | PERMISSIVE | authenticated | `(user_id = auth.uid())` |  |
| public.data_subject_requests | dsr_insert_admin | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.data_subject_requests | dsr_select_admin | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.data_subject_requests | dsr_update_admin | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.data_subject_requests | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.data_subject_requests | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.data_subject_requests | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.db_health_snapshots | Admins can view db health snapshots | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.deal_activities | Admins delete deal_activities | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.deal_activities | Members view deal_activities | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, auth.uid()) AND (EXISTS ( SELECT 1    FROM deals d   WHERE ((d.id = deal_activities.deal_id) AND (d.deleted_at IS NULL) AND deal_visivel(d.company_id, d.user_id, d.organization_id)))))` |  |
| public.deal_activities | SDR+ insert deal_activities | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.deal_activities | SDR+ update deal_activities | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.deal_lost_reasons | Admins delete lost reasons | DELETE | PERMISSIVE | authenticated | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |  |
| public.deal_lost_reasons | Members view lost reasons | SELECT | PERMISSIVE | authenticated | `((organization_id IS NOT NULL) AND is_org_member(organization_id, auth.uid()))` |  |
| public.deal_lost_reasons | SDR+ insert lost reasons | INSERT | PERMISSIVE | authenticated |  | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'sdr'::app_role))` |
| public.deal_lost_reasons | SDR+ update lost reasons | UPDATE | PERMISSIVE | authenticated | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'sdr'::app_role))` | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'sdr'::app_role))` |
| public.deal_predictions | Admins delete deal_predictions | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.deal_predictions | Members update deal_predictions | UPDATE | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` | `is_org_member(organization_id, auth.uid())` |
| public.deal_predictions | Members upsert deal_predictions | INSERT | PERMISSIVE | authenticated |  | `is_org_member(organization_id, auth.uid())` |
| public.deal_predictions | Members view deal_predictions | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, auth.uid()) AND (EXISTS ( SELECT 1    FROM deals d   WHERE ((d.id = deal_predictions.deal_id) AND (d.deleted_at IS NULL) AND deal_visivel(d.company_id, d.user_id, d.organization_id)))))` |  |
| public.deal_predictions | Service manage deal_predictions | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.deal_stages | Admins delete deal_stages | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.deal_stages | Admins manage deal_stages insert | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.deal_stages | Admins manage deal_stages update | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.deal_stages | Members view deal_stages | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.deal_stages | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.deal_stages | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.deal_stages | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.deal_task_calendar_links | Admins delete task calendar links | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.deal_task_calendar_links | Members view task calendar links | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.deal_task_calendar_links | SDR+ insert task calendar links | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.deal_task_calendar_links | SDR+ update task calendar links | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.deal_task_calendar_links | Service task calendar links | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.deal_tasks | Admins delete deal_tasks | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.deal_tasks | Members view deal_tasks | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, auth.uid()) AND (EXISTS ( SELECT 1    FROM deals d   WHERE ((d.id = deal_tasks.deal_id) AND (d.deleted_at IS NULL) AND deal_visivel(d.company_id, d.user_id, d.organization_id)))))` |  |
| public.deal_tasks | SDR+ insert deal_tasks | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.deal_tasks | SDR+ update deal_tasks | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.deals | Matriz permite apagar deals | DELETE | PERMISSIVE | authenticated | `has_permission(organization_id, auth.uid(), 'deals'::text, 'delete'::text)` |  |
| public.deals | Matriz permite atualizar deals | UPDATE | PERMISSIVE | authenticated | `has_permission(organization_id, auth.uid(), 'deals'::text, 'update'::text)` | `(has_permission(organization_id, auth.uid(), 'deals'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, auth.uid(), 'deals'::text, 'delete'::text)))` |
| public.deals | Matriz permite inserir deals | INSERT | PERMISSIVE | authenticated |  | `has_permission(organization_id, auth.uid(), 'deals'::text, 'create'::text)` |
| public.deals | Members view deals | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NULL) AND is_org_member(organization_id, auth.uid()) AND deal_visivel(company_id, user_id, organization_id))` |  |
| public.deals | Quem pode excluir enxerga a lixeira de deals | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NOT NULL) AND (has_permission(organization_id, auth.uid(), 'deals'::text, 'delete'::text) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |  |
| public.deals | Service manage deals | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.dlq_alert_history | Org members can read DLQ alert history | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.dlq_alert_settings | Org admins can delete DLQ alert settings | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.dlq_alert_settings | Org admins can insert DLQ alert settings | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.dlq_alert_settings | Org admins can update DLQ alert settings | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.dlq_alert_settings | Org members can read DLQ alert settings | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.dlq_alert_settings | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.dlq_alert_settings | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.dlq_alert_settings | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.dlq_health_snapshots | Org members can read DLQ snapshots | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.email_accounts | Delete email accounts by scope | DELETE | PERMISSIVE | authenticated | `(((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |  |
| public.email_accounts | Insert email accounts by scope | INSERT | PERMISSIVE | authenticated |  | `(((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |
| public.email_accounts | Quem pode excluir enxerga a lixeira de email_accounts | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NOT NULL) AND (((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role))))` |  |
| public.email_accounts | Service manage email_accounts | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.email_accounts | Update email accounts by scope | UPDATE | PERMISSIVE | authenticated | `(((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` | `(((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |
| public.email_accounts | View own or shared email accounts | SELECT | PERMISSIVE | authenticated | `((((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND is_org_member(organization_id, auth.uid()))) AND (deleted_at IS NULL))` |  |
| public.email_accounts | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.email_accounts | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.email_accounts | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.email_suppressions | Membros podem adicionar supressões manualmente | INSERT | PERMISSIVE | authenticated |  | `is_org_member(organization_id, auth.uid())` |
| public.email_suppressions | Membros podem atualizar supressões da sua organização | UPDATE | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` | `is_org_member(organization_id, auth.uid())` |
| public.email_suppressions | Membros podem remover supressões da sua organização | DELETE | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.email_suppressions | Membros veem supressões da sua organização | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |  |
| public.email_suppressions | Quem pode excluir enxerga a lixeira de email_suppressions | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NOT NULL) AND is_org_member(organization_id, auth.uid()))` |  |
| public.email_sync_log | Service manage email_sync_log | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.email_sync_log | View sync log by account scope | SELECT | PERMISSIVE | authenticated | `(EXISTS ( SELECT 1    FROM email_accounts ea   WHERE ((ea.id = email_sync_log.email_account_id) AND (((ea.scope_type = 'user'::text) AND (ea.user_id = auth.uid())) OR ((ea.scope_type = 'organization'::text) AND is_org_member(ea.organization_id, auth.uid()))))))` |  |
| public.email_templates | Admins delete email_templates | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.email_templates | Members insert email_templates | INSERT | PERMISSIVE | authenticated |  | `is_org_member(organization_id, auth.uid())` |
| public.email_templates | Members update email_templates | UPDATE | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` | `is_org_member(organization_id, auth.uid())` |
| public.email_templates | Members view email_templates | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |  |
| public.email_templates | Service manage email_templates | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.enrichment_provider_pricing | Admins manage enrichment_provider_pricing | ALL | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.enrichment_provider_pricing | Members view enrichment_provider_pricing | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.enrichment_provider_pricing | Service manage enrichment_provider_pricing | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.enrichment_provider_pricing | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.enrichment_provider_pricing | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.enrichment_provider_pricing | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.enrichment_provider_runs | Members view enrichment_provider_runs | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.enrichment_provider_runs | Service manage enrichment_provider_runs | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.feature_flags | Admins insert feature flags | INSERT | PERMISSIVE | authenticated |  | `(has_role(auth.uid(), 'admin'::app_role) AND COALESCE(((auth.jwt() ->> 'aal'::text) = 'aal2'::text), false))` |
| public.feature_flags | Admins update feature flags | UPDATE | PERMISSIVE | authenticated | `(has_role(auth.uid(), 'admin'::app_role) AND COALESCE(((auth.jwt() ->> 'aal'::text) = 'aal2'::text), false))` | `(has_role(auth.uid(), 'admin'::app_role) AND COALESCE(((auth.jwt() ->> 'aal'::text) = 'aal2'::text), false))` |
| public.feature_flags | Authenticated users view global feature flags | SELECT | PERMISSIVE | authenticated | `(organization_id IS NULL)` |  |
| public.feature_flags | Users can view their org feature flags | SELECT | PERMISSIVE | public | `(auth.uid() IN ( SELECT organization_members.user_id    FROM organization_members   WHERE (organization_members.organization_id = feature_flags.organization_id)))` |  |
| public.health_checks | health_checks_select_authenticated | SELECT | PERMISSIVE | authenticated | `true` |  |
| public.idempotency_keys | Users can insert their own idempotency keys | INSERT | PERMISSIVE | public |  | `(auth.uid() = user_id)` |
| public.idempotency_keys | Users can view their own idempotency keys | SELECT | PERMISSIVE | public | `(auth.uid() = user_id)` |  |
| public.incidents | Admins delete incidents | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.incidents | Members insert incidents | INSERT | PERMISSIVE | authenticated |  | `is_org_member(organization_id, auth.uid())` |
| public.incidents | Members update incidents | UPDATE | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` | `is_org_member(organization_id, auth.uid())` |
| public.incidents | Members view incidents | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |  |
| public.incidents | Service manage incidents | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.instagram_scrape_dead_letter | org members read ig dlq | SELECT | PERMISSIVE | authenticated | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |  |
| public.instagram_scrape_queue | Matriz permite apagar instagram_scrape_queue | DELETE | PERMISSIVE | authenticated | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'scrape_jobs'::text, 'delete'::text)` |  |
| public.instagram_scrape_queue | Matriz permite atualizar instagram_scrape_queue | UPDATE | PERMISSIVE | authenticated | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'scrape_jobs'::text, 'update'::text)` | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'scrape_jobs'::text, 'update'::text)` |
| public.instagram_scrape_queue | Matriz permite inserir instagram_scrape_queue | INSERT | PERMISSIVE | authenticated |  | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'scrape_jobs'::text, 'create'::text)` |
| public.instagram_scrape_queue | org members read ig queue | SELECT | PERMISSIVE | authenticated | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |  |
| public.instagram_scrape_results | org members read ig results | SELECT | PERMISSIVE | authenticated | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |  |
| public.intent_signals | Admins delete intent_signals | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.intent_signals | Members view intent_signals | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.intent_signals | SDR+ insert intent_signals | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.intent_signals | SDR+ update intent_signals | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.intent_signals | Service can manage intent_signals | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.ip_allowlist | Admins manage ip allowlist | ALL | PERMISSIVE | authenticated | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.ipc_config | Admins delete ipc_config | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.ipc_config | Admins manage ipc_config insert | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.ipc_config | Admins manage ipc_config update | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.ipc_config | Members view ipc_config | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.ipc_config | Service can manage ipc_config | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.ipc_config | Users can delete own ipc_config | DELETE | PERMISSIVE | authenticated | `(user_id = auth.uid())` |  |
| public.ipc_config | Users can manage org ipc_config | ALL | PERMISSIVE | public | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE ((organization_members.user_id = auth.uid()) AND (organization_members.role = ANY (ARRAY['admin'::app_role, 'sdr'::app_role])))))` | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE ((organization_members.user_id = auth.uid()) AND (organization_members.role = ANY (ARRAY['admin'::app_role, 'sdr'::app_role])))))` |
| public.ipc_config | Users can view org ipc_config | SELECT | PERMISSIVE | public | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |  |
| public.job_exports | Dono apaga as proprias exportacoes | DELETE | PERMISSIVE | authenticated | `(auth.uid() = user_id)` |  |
| public.job_exports | Dono atualiza exportacao com caminho canonico | UPDATE | PERMISSIVE | authenticated | `(auth.uid() = user_id)` | `((auth.uid() = user_id) AND ((file_url IS NULL) OR (file_url = ((((((user_id)::text \|\| '/'::text) \|\| (job_id)::text) \|\| '/'::text) \|\| (id)::text) \|\| '.csv'::text))))` |
| public.job_exports | Dono cria exportacao com caminho canonico | INSERT | PERMISSIVE | authenticated |  | `((auth.uid() = user_id) AND ((file_url IS NULL) OR (file_url = ((((((user_id)::text \|\| '/'::text) \|\| (job_id)::text) \|\| '/'::text) \|\| (id)::text) \|\| '.csv'::text))))` |
| public.job_exports | Dono le as proprias exportacoes | SELECT | PERMISSIVE | authenticated | `(auth.uid() = user_id)` |  |
| public.lead_score_models | lead_score_models: admin escreve | ALL | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.lead_score_models | lead_score_models: membro le | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.lead_score_models | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.lead_score_models | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.lead_score_models | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.lead_scores | Admins delete lead_scores | DELETE | PERMISSIVE | authenticated | `(((organization_id IS NULL) AND (user_id = auth.uid())) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |  |
| public.lead_scores | Members update lead_scores | UPDATE | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` | `is_org_member(organization_id, auth.uid())` |
| public.lead_scores | Members upsert own lead_scores | INSERT | PERMISSIVE | authenticated |  | `is_org_member(organization_id, auth.uid())` |
| public.lead_scores | Members view lead_scores | SELECT | PERMISSIVE | authenticated | `(((organization_id IS NULL) AND (user_id = auth.uid())) OR is_org_member(organization_id, auth.uid()))` |  |
| public.lead_scores | Service manage lead_scores | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.login_attempts | Servico interno apenas | ALL | PERMISSIVE | authenticated | `false` | `false` |
| public.lusha_contacts | lc_delete | DELETE | PERMISSIVE | public | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |  |
| public.lusha_contacts | lc_insert | INSERT | PERMISSIVE | authenticated |  | `((user_id = auth.uid()) AND has_org_role(organization_id, auth.uid(), 'viewer'::app_role))` |
| public.lusha_contacts | lc_select | SELECT | PERMISSIVE | public | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |  |
| public.lusha_contacts | lc_service_role | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.lusha_contacts | lc_update | UPDATE | PERMISSIVE | public | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| public.lusha_credit_usage_log | org_members_view_credit_usage | SELECT | PERMISSIVE | authenticated | `((organization_id IS NOT NULL) AND is_org_member(organization_id, auth.uid()))` |  |
| public.lusha_credit_usage_log | service_role_full_credit_usage | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.lusha_dm_search_history | Users manage own dm history | ALL | PERMISSIVE | public | `(auth.uid() = user_id)` | `(auth.uid() = user_id)` |
| public.lusha_search_sessions | lss_delete | DELETE | PERMISSIVE | public | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |  |
| public.lusha_search_sessions | lss_insert | INSERT | PERMISSIVE | public |  | `((user_id = auth.uid()) AND (organization_id = default_org_for_current_user()))` |
| public.lusha_search_sessions | lss_select | SELECT | PERMISSIVE | public | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |  |
| public.lusha_search_sessions | lss_service_role | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.lusha_search_sessions | lss_update | UPDATE | PERMISSIVE | public | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| public.message_channels | Admins create message channels | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |
| public.message_channels | Admins delete message channels | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |  |
| public.message_channels | Admins update message channels | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |
| public.message_channels | Admins view message channels | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NULL) AND is_org_member(organization_id, auth.uid()) AND has_org_role(organization_id, auth.uid(), 'manager'::app_role))` |  |
| public.message_channels | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.message_channels | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.message_channels | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.message_logs | Admin delete message logs | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.message_logs | Org members view message logs | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.message_logs | SDR+ insert message logs | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.message_logs | SDR+ update message logs | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.mirror_carriers | mirror_carriers_read | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.mirror_contacts | mirror_contacts_read | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.mirror_employees | mirror_employees_read | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.mirror_origins | mirror_origins_read | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.mirror_suppliers | mirror_suppliers_read | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.next_best_actions | Admins delete next_best_actions | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.next_best_actions | Members update next_best_actions | UPDATE | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` | `is_org_member(organization_id, auth.uid())` |
| public.next_best_actions | Members upsert next_best_actions | INSERT | PERMISSIVE | authenticated |  | `is_org_member(organization_id, auth.uid())` |
| public.next_best_actions | Members view next_best_actions | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.next_best_actions | Service manage next_best_actions | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.notifications | Service can manage notifications | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.notifications | Users can delete own notifications | DELETE | PERMISSIVE | authenticated | `(user_id = ( SELECT auth.uid() AS uid))` |  |
| public.notifications | Users can insert own notifications | INSERT | PERMISSIVE | authenticated |  | `(user_id = ( SELECT auth.uid() AS uid))` |
| public.notifications | Users can update own notifications | UPDATE | PERMISSIVE | authenticated | `(user_id = ( SELECT auth.uid() AS uid))` | `(user_id = ( SELECT auth.uid() AS uid))` |
| public.notifications | Users can view own notifications | SELECT | PERMISSIVE | authenticated | `(user_id = ( SELECT auth.uid() AS uid))` |  |
| public.oauth_sandbox_snapshots | Admins delete oauth snapshots | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.oauth_sandbox_snapshots | Admins insert oauth snapshots | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (user_id = auth.uid()))` |
| public.oauth_sandbox_snapshots | Admins update oauth snapshots | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.oauth_sandbox_snapshots | Members view oauth snapshots | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.oauth_sandbox_snapshots | Users can manage org oauth_snapshots | ALL | PERMISSIVE | public | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE ((organization_members.user_id = auth.uid()) AND (organization_members.role = 'admin'::app_role))))` | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE ((organization_members.user_id = auth.uid()) AND (organization_members.role = 'admin'::app_role))))` |
| public.oauth_sandbox_snapshots | Users can view org oauth_snapshots | SELECT | PERMISSIVE | public | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |  |
| public.oauth_sandbox_snapshots | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.oauth_sandbox_snapshots | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.oauth_sandbox_snapshots | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.oracle_rate_limits | org_members_view_rate_limits | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.oracle_rate_limits | service_role_full_rate_limits | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.org_credit_budgets | org_credit_budgets_select_admin | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.org_credit_budgets | org_credit_budgets_service_role | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.org_function_rate_limits | service_role_full_org_function_rate_limits | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.org_integrations | admins delete integrations | DELETE | PERMISSIVE | authenticated | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |  |
| public.org_integrations | admins insert integrations | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.org_integrations | admins update integrations | UPDATE | PERMISSIVE | authenticated | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.org_integrations | admins view integrations | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role)` |  |
| public.org_proxies | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.org_proxies | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.org_proxies | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.org_proxies | org admins delete org_proxies | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.org_proxies | org admins insert org_proxies | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.org_proxies | org admins read org_proxies | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.org_proxies | org admins update org_proxies | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.org_retry_policies | Org members view active policy | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.org_scrape_rate_limits | Org admins manage rate limits | ALL | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.org_scrape_rate_limits | Org members view rate limits | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.org_scrape_rate_limits | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.org_scrape_rate_limits | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.org_scrape_rate_limits | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.org_violation_alert_settings | Admins can delete settings | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.org_violation_alert_settings | Admins can read settings | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.org_violation_alert_settings | Admins can update settings | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.org_violation_alert_settings | Admins can upsert settings | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.org_violation_alert_settings | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.org_violation_alert_settings | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.org_violation_alert_settings | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.org_violation_alerts | Admins can view alerts | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.organization_invites | Admin cria convite com e-mail do convidado | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (created_by = auth.uid()) AND (email IS NOT NULL) AND (btrim(email) <> ''::text) AND (btrim(email) ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text) AND aal2_quando_mfa_obrigatorio())` |
| public.organization_invites | Admin da organizacao ve os convites | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.organization_invites | Admins can delete invites | DELETE | PERMISSIVE | authenticated | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |  |
| public.organization_invites | Admins can revoke invites | UPDATE | PERMISSIVE | authenticated | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.organization_members | Admins can add members | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.organization_members | Admins can remove members or self leave | DELETE | PERMISSIVE | authenticated | `((has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio()) OR (user_id = auth.uid()))` |  |
| public.organization_members | Admins can update members | UPDATE | PERMISSIVE | authenticated | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.organization_members | Members can view co-members | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |  |
| public.organizations | Admins can update organizations | UPDATE | PERMISSIVE | authenticated | `(has_org_role(id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` | `(has_org_role(id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.organizations | Authenticated users can create organizations | INSERT | PERMISSIVE | authenticated |  | `(owner_id = auth.uid())` |
| public.organizations | Members can view their organizations | SELECT | PERMISSIVE | authenticated | `(is_org_member(id, auth.uid()) OR (owner_id = auth.uid()))` |  |
| public.organizations | Owner can delete organization | DELETE | PERMISSIVE | authenticated | `((owner_id = auth.uid()) AND aal2_quando_mfa_obrigatorio())` |  |
| public.partition_advisories | Admins reconhecem recomendações de partição | UPDATE | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` | `has_role(auth.uid(), 'admin'::app_role)` |
| public.partition_advisories | Admins veem recomendações de partição | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.partition_advisories | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.partition_advisories | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.partition_advisories | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.partition_policies | Admins gerenciam políticas de partição | ALL | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` | `has_role(auth.uid(), 'admin'::app_role)` |
| public.partition_policies | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.partition_policies | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.partition_policies | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.pg_net_health_snapshots | admins read pg_net snapshots | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.pii_redaction_rules | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.pii_redaction_rules | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.pii_redaction_rules | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.pii_redaction_rules | pii_rules_write_admin | ALL | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.places_api_usage | Members can read org places usage | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.plans | plans_select_authenticated | SELECT | PERMISSIVE | authenticated | `true` |  |
| public.plans | service_role_full_plans | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.profiles | Users can delete own profile | DELETE | PERMISSIVE | authenticated | `(id = auth.uid())` |  |
| public.profiles | Users can insert own profile | INSERT | PERMISSIVE | authenticated |  | `(auth.uid() = id)` |
| public.profiles | Users can update own profile | UPDATE | PERMISSIVE | authenticated | `(auth.uid() = id)` |  |
| public.profiles | Users can view own profile | SELECT | PERMISSIVE | authenticated | `(auth.uid() = id)` |  |
| public.public_api_event_stream | public_api_event_stream_select_org | SELECT | PERMISSIVE | authenticated | `((organization_id IS NOT NULL) AND is_org_member(organization_id, auth.uid()))` |  |
| public.push_subscriptions | push_subscriptions_delete_own | DELETE | PERMISSIVE | authenticated | `(user_id = auth.uid())` |  |
| public.push_subscriptions | push_subscriptions_insert_own | INSERT | PERMISSIVE | authenticated |  | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |
| public.push_subscriptions | push_subscriptions_select_own | SELECT | PERMISSIVE | authenticated | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |  |
| public.push_subscriptions | push_subscriptions_update_own | UPDATE | PERMISSIVE | authenticated | `(user_id = auth.uid())` | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |
| public.qa_reaper_runs | qa_reaper_runs_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.qa_reaper_runs | service_role manages reaper runs | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.qa_test_runs | qa_runs_service_role_all | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.qa_test_runs | qa_test_runs_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.queue_sla_defaults | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.queue_sla_defaults | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.queue_sla_defaults | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.queue_sla_defaults | queue_sla_defaults_so_admin_apaga | DELETE | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.queue_sla_defaults | queue_sla_defaults_so_admin_edita | UPDATE | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` | `has_role(auth.uid(), 'admin'::app_role)` |
| public.queue_sla_defaults | queue_sla_defaults_so_admin_grava | INSERT | PERMISSIVE | authenticated |  | `has_role(auth.uid(), 'admin'::app_role)` |
| public.queue_sla_defaults | queue_sla_defaults_so_admin_le | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.queue_sla_defaults | queue_sla_defaults_svc | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.queue_sla_history | queue_sla_history_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.reaper_alert_history | reaper_alert_history_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.reaper_alert_history | service_role manages reaper history | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.reaper_alert_settings | admins read reaper settings | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.reaper_alert_settings | admins update reaper settings | UPDATE | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` | `has_role(auth.uid(), 'admin'::app_role)` |
| public.reaper_alert_settings | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.reaper_alert_settings | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.reaper_alert_settings | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.reaper_alert_settings | service_role manages reaper settings | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.retry_policy_advisories | Advisories select scoped | SELECT | PERMISSIVE | authenticated | `(((organization_id IS NULL) AND has_role(auth.uid(), 'admin'::app_role)) OR ((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |  |
| public.robots_cache | robots_cache_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.robots_cache | robots_cache_svc | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.role_permissions | Admins delete role_permissions | DELETE | PERMISSIVE | authenticated | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |  |
| public.role_permissions | Admins insert role_permissions | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.role_permissions | Admins update role_permissions | UPDATE | PERMISSIVE | authenticated | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.role_permissions | Members view role_permissions | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.role_permissions | Service manage role_permissions | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.sales_goals | Admins delete goals | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.sales_goals | Members view goals | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.sales_goals | SDR+ insert goals | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.sales_goals | SDR+ update goals | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.satisfaction_responses | Admins delete responses | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.satisfaction_responses | Members view responses | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.satisfaction_responses | SDR+ insert responses | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.satisfaction_surveys | Admins delete surveys | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.satisfaction_surveys | Members view surveys | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.satisfaction_surveys | SDR+ insert surveys | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.satisfaction_surveys | SDR+ update surveys | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.scheduled_report_runs | Service manage scheduled_report_runs | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.scheduled_report_runs | Users view own scheduled_report_runs | SELECT | PERMISSIVE | authenticated | `(user_id = auth.uid())` |  |
| public.scheduled_reports | Service manage scheduled_reports | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.scheduled_reports | Users view own scheduled_reports | SELECT | PERMISSIVE | authenticated | `((user_id = auth.uid()) AND (deleted_at IS NULL))` |  |
| public.scheduled_reports | Usuario agenda relatorio da propria organizacao | INSERT | PERMISSIVE | authenticated |  | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |
| public.scheduled_reports | Usuario edita relatorio da propria organizacao | UPDATE | PERMISSIVE | authenticated | `((user_id = auth.uid()) AND ((organization_id IS NULL) OR is_org_member(organization_id, auth.uid())))` | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |
| public.scrape_dead_letter | Org members view dead letter | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.scrape_jobs | Matriz permite apagar scrape_jobs | DELETE | PERMISSIVE | authenticated | `has_permission(organization_id, auth.uid(), 'scrape_jobs'::text, 'delete'::text)` |  |
| public.scrape_jobs | Matriz permite atualizar scrape_jobs | UPDATE | PERMISSIVE | authenticated | `has_permission(organization_id, auth.uid(), 'scrape_jobs'::text, 'update'::text)` | `has_permission(organization_id, auth.uid(), 'scrape_jobs'::text, 'update'::text)` |
| public.scrape_jobs | Matriz permite inserir scrape_jobs | INSERT | PERMISSIVE | authenticated |  | `has_permission(organization_id, auth.uid(), 'scrape_jobs'::text, 'create'::text)` |
| public.scrape_jobs | Members view scrape_jobs | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.scrape_jobs | Service can manage scrape_jobs | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.scrape_queue | Org members view scrape queue | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.scrape_results | Admins delete scrape_results | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role)` |  |
| public.scrape_results | Members insert scrape_results | INSERT | PERMISSIVE | authenticated |  | `is_org_member(organization_id, ( SELECT auth.uid() AS uid))` |
| public.scrape_results | Members view scrape_results | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, ( SELECT auth.uid() AS uid))` |  |
| public.scrape_results | SDR+ update scrape_results | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'sdr'::app_role)` | `has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'sdr'::app_role)` |
| public.scrape_results | Service can manage scrape_results | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.scrape_results | Users can delete own scrape_results | DELETE | PERMISSIVE | authenticated | `(user_id = ( SELECT auth.uid() AS uid))` |  |
| public.scrape_worker_state | scrape_worker_state_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.scrape_worker_state | scrape_worker_state_svc | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.sla_alert_history | sla_alert_history_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.sla_alert_settings | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.sla_alert_settings | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.sla_alert_settings | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.sla_alert_settings | sla_alert_settings_admin_delete | DELETE | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.sla_alert_settings | sla_alert_settings_admin_insert | INSERT | PERMISSIVE | authenticated |  | `has_role(auth.uid(), 'admin'::app_role)` |
| public.sla_alert_settings | sla_alert_settings_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.sla_alert_settings | sla_alert_settings_admin_update | UPDATE | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.sla_autotune_runs | sla_autotune_runs_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.sla_snapshots | sla_snapshots_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.sla_snapshots | sla_snapshots_svc | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.stakeholders | Matriz permite apagar stakeholders | DELETE | PERMISSIVE | authenticated | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'delete'::text)` |  |
| public.stakeholders | Matriz permite atualizar stakeholders | UPDATE | PERMISSIVE | authenticated | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'update'::text)` | `(has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'delete'::text)))` |
| public.stakeholders | Matriz permite inserir stakeholders | INSERT | PERMISSIVE | authenticated |  | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'create'::text)` |
| public.stakeholders | Members view stakeholders | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, ( SELECT auth.uid() AS uid)) AND (deleted_at IS NULL))` |  |
| public.stakeholders | Service can manage stakeholders | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.team_members | Managers add team members | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, auth.uid(), 'manager'::app_role) AND (EXISTS ( SELECT 1    FROM teams t   WHERE ((t.id = team_members.team_id) AND (t.organization_id = team_members.organization_id) AND (t.deleted_at IS NULL)))) AND is_org_member(organization_id, user_id))` |
| public.team_members | Managers remove team members | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |  |
| public.team_members | Members view team members | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.team_members | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.team_members | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.team_members | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.teams | Managers create teams | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |
| public.teams | Managers delete teams | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |  |
| public.teams | Managers update teams | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |
| public.teams | Members view teams | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |  |
| public.teams | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.teams | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.teams | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.user_roles | Service role can manage user roles | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.user_roles | Users can view their own roles | SELECT | PERMISSIVE | authenticated | `(auth.uid() = user_id)` |  |
| public.vault_cookie_alert_history | vault_cookie_alert_history_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.vault_cookie_snapshots | vault_cookie_snapshots_admin_select | SELECT | PERMISSIVE | authenticated | `has_role(auth.uid(), 'admin'::app_role)` |  |
| public.warmup_profiles | Admins delete warmup_profiles | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.warmup_profiles | Admins insert warmup_profiles | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.warmup_profiles | Admins update warmup_profiles | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| public.warmup_profiles | Members view warmup_profiles | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.warmup_profiles | Service manage warmup_profiles | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.warmup_profiles | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.warmup_profiles | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.warmup_profiles | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.web_scrape_dead_letter | web_scrape_dl_org_select | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.web_scrape_queue | web_scrape_queue_org_select | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.web_scrape_results | web_scrape_results_org_select | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.webhook_deliveries | Admins replay deliveries | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (status = 'pending'::text) AND (attempts = 0))` |
| public.webhook_deliveries | Admins view deliveries | SELECT | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.webhook_deliveries | Service manage deliveries | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.webhook_deliveries | mfa_admin_delete | DELETE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.webhook_deliveries | mfa_admin_insert | INSERT | RESTRICTIVE | authenticated |  | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| public.webhook_deliveries | mfa_admin_update | UPDATE | RESTRICTIVE | authenticated | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |  |
| public.webhooks | Admins delete webhooks | DELETE | PERMISSIVE | authenticated | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |  |
| public.webhooks | Admins insert webhooks | INSERT | PERMISSIVE | authenticated |  | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.webhooks | Admins update webhooks | UPDATE | PERMISSIVE | authenticated | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| public.webhooks | Admins view webhooks | SELECT | PERMISSIVE | authenticated | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (deleted_at IS NULL))` |  |
| public.webhooks | Quem pode excluir enxerga a lixeira de webhooks | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |  |
| public.webhooks | Service manage webhooks | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.workflow_run_events | Members view workflow_run_events | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.workflow_run_events | Service manage workflow_run_events | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.workflow_runs | Admins delete workflow_runs | DELETE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |  |
| public.workflow_runs | Members view workflow_runs | SELECT | PERMISSIVE | authenticated | `is_org_member(organization_id, auth.uid())` |  |
| public.workflow_runs | SDR+ insert workflow_runs | INSERT | PERMISSIVE | authenticated |  | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.workflow_runs | SDR+ update workflow_runs | UPDATE | PERMISSIVE | authenticated | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| public.workflow_runs | Service can manage workflow_runs | ALL | PERMISSIVE | service_role | `true` | `true` |
| public.workflow_runs | Users can delete own workflow_runs | DELETE | PERMISSIVE | authenticated | `(user_id = auth.uid())` |  |
| public.workflows | Matriz permite apagar workflows | DELETE | PERMISSIVE | authenticated | `has_permission(organization_id, auth.uid(), 'workflows'::text, 'delete'::text)` |  |
| public.workflows | Matriz permite atualizar workflows | UPDATE | PERMISSIVE | authenticated | `has_permission(organization_id, auth.uid(), 'workflows'::text, 'update'::text)` | `(has_permission(organization_id, auth.uid(), 'workflows'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, auth.uid(), 'workflows'::text, 'delete'::text)))` |
| public.workflows | Matriz permite inserir workflows | INSERT | PERMISSIVE | authenticated |  | `has_permission(organization_id, auth.uid(), 'workflows'::text, 'create'::text)` |
| public.workflows | Members view workflows | SELECT | PERMISSIVE | authenticated | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |  |
| public.workflows | Quem pode excluir enxerga a lixeira de workflows | SELECT | PERMISSIVE | authenticated | `((deleted_at IS NOT NULL) AND (has_permission(organization_id, auth.uid(), 'workflows'::text, 'delete'::text) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |  |
| public.workflows | Service can manage workflows | ALL | PERMISSIVE | service_role | `true` | `true` |
