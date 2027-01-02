# 10 · ACESSO E SEGURANÇA — quem pode o quê

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `d4e9a3950d` · branch `main` · 2027-01-02 10:22 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## Perfis / roles identificados

`admin`, `agent`, `denied`, `granted`, `input`, `manager`, `sdr`, `user`, `viewer`

- Tabelas de perfil/permissão: `organization_members`, `user_roles`, `role_permissions`, `team_members`
- Colunas de perfil: `stakeholders.role` (text), `agent_chat_messages.role` (TEXT NOT NULL CHECK (role IN ('user', 'agent'))), `organization_members.role` (public.app_role NOT NULL SET DEFAULT 'viewer'::public.app_role), `organization_invites.role` (public.app_role NOT NULL SET DEFAULT 'viewer'::public.app_role), `user_roles.role` (public.app_role NOT NULL), `role_permissions.role` (public.app_role not null)
- Claims do JWT usados em políticas/funções: `aal`
- Funções usadas dentro de políticas RLS (a regra real está no corpo delas — veja `06`): `default_org_for_current_user`, `has_org_role`, `has_permission`, `has_role`, `is_org_member`, `pode_ver_registro`

## Matriz tabela × operação → quem pode (derivada das políticas RLS)

| Tabela | RLS | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|---|
| `account_deletion_requests` | enabled | authenticated: user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role)<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `agent_chat_messages` | enabled | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() | — | authenticated: user_id = auth.uid() |
| `api_keys` | enabled | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND deleted_at IS NULL<br>authenticated: deleted_at IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() |
| `api_latency_alert_history` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `api_latency_alert_settings` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `api_latency_snapshots` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `api_org_rate_limits` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `api_rate_limits` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.api_keys k WHERE k.id = api_rate_limits.api_key_id AND k.user_id = auth.uid() )<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `api_request_logs` | enabled | service_role: true<br>public: organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.has_permission | service_role: true | service_role: true | service_role: true |
| `apollo_rate_state` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `apollo_search_cache` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `arquivo_de_comandos` | enabled | service_role: true | — | — | — |
| `arquivo_de_linhas` | enabled | service_role: true | — | — | — |
| `audit_log_stream_deliveries` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | — | — | — |
| `audit_log_streams` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | — | — | — |
| `audit_logs` | enabled | service_role: true<br>authenticated: ((organization_id IS NULL) AND (actor_id = auth.uid()))<br>public: ((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND has_permission(organization_id, <br>public: ((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND has_permission(organization_id,  | service_role: true | service_role: true | service_role: true |
| `auth_rate_limits` | enabled | public: false | public: false | public: false | public: false |
| `automation_alerts` | enabled | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id |
| `automation_execution_logs` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.is_org_member(organization_id, auth.uid()) | — | authenticated: (organization_id IS NULL AND public.has_role(auth.uid(), 'admin'::public.app_role)) OR ( organization_id IS NOT NULL AND publ<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) |
| `automation_steps` | enabled | public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() ) | authenticated: organization_id IN (SELECT organization_members.organization_id FROM public.organization_members WHERE organization_members.u | authenticated: organization_id IN (SELECT organization_members.organization_id FROM public.organization_members WHERE organization_members.u | public: organization_id IN (SELECT organization_members.organization_id FROM public.organization_members WHERE organization_members.user_id  |
| `bi_embed_tokens` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | authenticated: (has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (created_by = auth.uid())) | authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) | authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) |
| `bulk_imports` | enabled | authenticated: user_id = auth.uid()<br>service_role: true | authenticated: user_id = auth.uid()<br>service_role: true | service_role: true | service_role: true |
| `campaign_events` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `campaign_meetings` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `campaign_messages` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | — | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `campaign_recipients` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `campaign_replies` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `campaign_warmup_state` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `campaigns` | enabled | service_role: true<br>authenticated: deleted_at is null and public.is_org_member(organization_id, auth.uid()) and public.pode_ver_registro(visibility, user_id, or<br>authenticated: deleted_at IS NOT NULL AND ( public.has_permission(organization_id, auth.uid(), 'campaigns', 'delete') OR public.has_org_role | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'campaigns', 'create') | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'campaigns', 'update') | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'campaigns', 'delete') |
| `changelog_entries` | enabled | authenticated: true<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `circuit_breaker_alert_history` | enabled | authenticated: public.has_role(auth.uid(), 'admin')<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `circuit_breaker_alert_settings` | enabled | authenticated: public.has_role(auth.uid(), 'admin')<br>authenticated: public.has_role(auth.uid(), 'admin')<br>service_role: true | authenticated: public.has_role(auth.uid(), 'admin')<br>service_role: true | authenticated: public.has_role(auth.uid(), 'admin')<br>service_role: true | authenticated: public.has_role(auth.uid(), 'admin')<br>service_role: true |
| `circuit_breaker_snapshots` | enabled | authenticated: true<br>service_role: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | service_role: true | service_role: true | service_role: true |
| `circuit_breakers` | enabled | public: auth.role() = 'authenticated' | — | — | — |
| `client_error_reports` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `cnpj_enrich_cache` | enabled | — | — | — | — |
| `cnpj_enrich_queue` | enabled | authenticated: requested_by = auth.uid() | authenticated: requested_by = auth.uid() | — | — |
| `cnpj_enrich_rate_state` | enabled | — | — | — | — |
| `companies` | enabled | service_role: true<br>authenticated: ((deleted_at IS NULL) AND is_org_member(organization_id, auth.uid()) AND pode_ver_registro(visibility, user_id, organization_<br>authenticated: ((deleted_at IS NOT NULL) AND (has_permission(organization_id, auth.uid(), 'companies'::text, 'delete'::text) OR has_org_role | service_role: true<br>authenticated: has_permission(organization_id, auth.uid(), 'companies'::text, 'create'::text) | service_role: true<br>authenticated: has_permission(organization_id, auth.uid(), 'companies'::text, 'update'::text) | service_role: true<br>authenticated: has_permission(organization_id, auth.uid(), 'companies'::text, 'delete'::text) |
| `company_lifecycle_history` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `company_reviews` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.is_org_member(organization_id, auth.uid()) |
| `company_score_history` | enabled | authenticated: organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'viewer') | service_role: true | — | — |
| `consent_records` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role) and created_by = auth.uid() | — | — |
| `consentimento_atual` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `cron_http_archive` | enabled | — | — | — | — |
| `cron_http_pedidos` | enabled | — | — | — | — |
| `cron_job_esperado` | enabled | — | — | — | — |
| `dashboard_layouts` | enabled | authenticated: user_id = auth.uid()<br>service_role: true | service_role: true<br>authenticated: user_id = auth.uid() and (organization_id is null or public.is_org_member(organization_id, auth.uid())) | service_role: true<br>authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid()<br>service_role: true |
| `data_subject_requests` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | — |
| `db_health_snapshots` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | — | — | — |
| `deal_activities` | enabled | authenticated: is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `deal_lost_reason_stats` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `deal_lost_reasons` | enabled | authenticated: organization_id IS NOT NULL AND public.is_org_member(organization_id, auth.uid()) | authenticated: organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'admin') |
| `deal_predictions` | enabled | service_role: true<br>authenticated: is_org_member(organization_id, auth.uid()) | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true |
| `deal_stages` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `deal_task_calendar_links` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr')<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr')<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true |
| `deal_tasks` | enabled | authenticated: is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `deals` | enabled | service_role: true<br>authenticated: deleted_at IS NOT NULL AND ( public.has_permission(organization_id, auth.uid(), 'deals', 'delete') OR public.has_org_role(org<br>authenticated: (is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL)) | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'deals', 'create') | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'deals', 'update') | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'deals', 'delete') |
| `dlq_alert_history` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `dlq_alert_settings` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `dlq_health_snapshots` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `email_accounts` | enabled | service_role: true<br>authenticated: (((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND is_org_member(organizat<br>authenticated: deleted_at IS NOT NULL AND ( (scope_type = 'user' AND user_id = auth.uid()) OR ( scope_type = 'organization' AND public.has_o | authenticated: (scope_type = 'user' AND user_id = auth.uid()) OR (scope_type = 'organization' AND public.has_org_role(organization_id, auth.<br>service_role: true | authenticated: (scope_type = 'user' AND user_id = auth.uid()) OR (scope_type = 'organization' AND public.has_org_role(organization_id, auth.<br>service_role: true | authenticated: (scope_type = 'user' AND user_id = auth.uid()) OR (scope_type = 'organization' AND public.has_org_role(organization_id, auth.<br>service_role: true |
| `email_suppressions` | enabled | authenticated: is_org_member(organization_id, auth.uid()) AND deleted_at IS NULL<br>authenticated: deleted_at IS NOT NULL AND public.is_org_member(organization_id, auth.uid()) | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.is_org_member(organization_id, auth.uid()) |
| `email_sync_log` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.email_accounts ea WHERE ea.id = email_sync_log.email_account_id AND ( (ea.scope_type = 'user' A<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `email_template_stats` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `email_templates` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) and deleted_at is null<br>service_role: true | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true |
| `enrichment_provider_pricing` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true |
| `enrichment_provider_runs` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `feature_flags` | enabled | public: organization_id IS NULL OR organization_id = public.default_org_for_current_user()<br>service_role: true<br>public: (auth.uid() IN ( SELECT organization_members.user_id FROM organization_members WHERE (organization_members.organization_id = feature<br>authenticated: organization_id IS NULL | service_role: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) AND COALESCE((auth.jwt() ->> 'aal') = 'aal2', false) | service_role: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) AND COALESCE((auth.jwt() ->> 'aal') = 'aal2', false) | service_role: true |
| `health_checks` | enabled | public: auth.role() = 'authenticated' | — | — | — |
| `idempotency_keys` | enabled | public: auth.uid() = user_id | public: auth.uid() = user_id<br>public: auth.uid() = user_id | — | — |
| `incidents` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) and deleted_at is null<br>service_role: true | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true |
| `indicadores_360_chaves` | enabled | — | — | — | — |
| `instagram_scrape_dead_letter` | enabled | authenticated: organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()) | — | — | — |
| `instagram_scrape_queue` | enabled | authenticated: organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()) | authenticated: organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = (SELECT auth.uid())) | authenticated: organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = (SELECT auth.uid())) | authenticated: organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = (SELECT auth.uid())) |
| `instagram_scrape_results` | enabled | authenticated: organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()) | — | — | — |
| `intent_signals` | enabled | service_role: true<br>authenticated: public.is_org_member(organization_id, auth.uid()) | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `ip_allowlist` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() |
| `ipc_config` | enabled | service_role: true<br>authenticated: public.is_org_member(organization_id, auth.uid())<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() )<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role IN ('admin', 'sdr') | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role IN ('admin', 'sdr') | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role IN ('admin', 'sdr') | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role IN ('admin', 'sdr')<br>authenticated: user_id = auth.uid() |
| `job_exports` | enabled | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id AND ( file_url IS NULL OR file_url = user_id::text \|\| '/' \|\| job_id::text \|\| '/' \|\| id::text \|\| '.csv' ) | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id |
| `lead_score_models` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `lead_scores` | enabled | authenticated: organization_id is null and user_id = auth.uid() or public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: organization_id is null and user_id = auth.uid() or public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true |
| `login_attempts` | enabled | authenticated: false | authenticated: false | authenticated: false | authenticated: false |
| `lusha_contacts` | enabled | public: organization_id = public.default_org_for_current_user()<br>service_role: true | service_role: true<br>authenticated: user_id = auth.uid() AND public.has_org_role(organization_id, auth.uid(), 'viewer'::public.app_role) | public: organization_id = public.default_org_for_current_user()<br>service_role: true | public: organization_id = public.default_org_for_current_user()<br>service_role: true |
| `lusha_credit_usage_log` | enabled | authenticated: organization_id IS NOT NULL AND public.is_org_member(organization_id, auth.uid())<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `lusha_dm_search_history` | enabled | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id |
| `lusha_search_sessions` | enabled | service_role: true<br>public: user_id = auth.uid() OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | public: user_id = auth.uid() AND organization_id = public.default_org_for_current_user()<br>service_role: true | service_role: true<br>public: user_id = auth.uid() OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | service_role: true<br>public: user_id = auth.uid() OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) |
| `message_channels` | enabled | authenticated: deleted_at is null and public.is_org_member(organization_id, auth.uid()) and public.has_org_role(organization_id, auth.uid(), | authenticated: public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role) |
| `message_logs` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) |
| `mirror_carriers` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | — | — | — |
| `mirror_contacts` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | — | — | — |
| `mirror_employees` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | — | — | — |
| `mirror_origins` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | — | — | — |
| `mirror_suppliers` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | — | — | — |
| `next_best_actions` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true |
| `notifications` | enabled | service_role: true<br>authenticated: (user_id = auth.uid()) | service_role: true<br>authenticated: (user_id = auth.uid()) | service_role: true<br>authenticated: (user_id = auth.uid()) | service_role: true<br>authenticated: (user_id = auth.uid()) |
| `oauth_sandbox_snapshots` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() )<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role = 'admin' ) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid()<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role = 'admin' ) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role = 'admin' ) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)<br>public: organization_id IN ( SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() AND role = 'admin' ) |
| `oauth_state_nonces` | enabled | — | — | — | — |
| `oracle_rate_limits` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `oracle_v2_health` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `org_credit_budgets` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `org_function_rate_limits` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `org_integrations` | enabled | authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) | authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) | authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) | authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) |
| `org_leaderboard` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `org_proxies` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `org_retry_policies` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `org_scrape_rate_limits` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `org_violation_alert_settings` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) |
| `org_violation_alerts` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | — | — | — |
| `organization_invites` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND created_by = auth.uid() AND email IS NOT NULL  | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() |
| `organization_members` | enabled | authenticated: is_org_member(organization_id, auth.uid()) AND deleted_at IS NULL | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() | authenticated: ( public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() ) OR us |
| `organizations` | enabled | authenticated: public.is_org_member(id, auth.uid()) OR owner_id = auth.uid() | authenticated: owner_id = auth.uid() | authenticated: public.has_org_role(id, auth.uid(), 'admin'::public.app_role) AND public.aal2_quando_mfa_obrigatorio() | authenticated: owner_id = auth.uid() AND public.aal2_quando_mfa_obrigatorio() |
| `organizations_deleted_audit` | enabled | — | — | — | — |
| `partition_advisories` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | — | authenticated: public.has_role(auth.uid(), 'admin') | — |
| `partition_policies` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `pg_net_health_snapshots` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | — | — | — |
| `pii_redaction_rules` | enabled | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) |
| `places_api_usage` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `plans` | enabled | authenticated: true<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `profiles` | enabled | authenticated: auth.uid() = id | authenticated: auth.uid() = id | authenticated: auth.uid() = id | authenticated: id = auth.uid() |
| `public_api_event_stream` | enabled | authenticated: organization_id IS NOT NULL AND public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `push_subscriptions` | enabled | authenticated: user_id = auth.uid() AND public.is_org_member(organization_id, auth.uid()) | authenticated: user_id = auth.uid() AND public.is_org_member(organization_id, auth.uid()) | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() |
| `qa_ingest_tokens` | enabled | — | — | — | — |
| `qa_reaper_runs` | enabled | authenticated: true<br>service_role: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | service_role: true | service_role: true | service_role: true |
| `qa_test_runs` | enabled | authenticated: true<br>service_role: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | service_role: true | service_role: true | service_role: true |
| `queue_sla_defaults` | enabled | authenticated: true<br>service_role: true | authenticated: public.has_role(auth.uid(), 'admin'::app_role)<br>service_role: true | authenticated: public.has_role(auth.uid(), 'admin'::app_role)<br>service_role: true | authenticated: has_role(auth.uid(), 'admin'::app_role)<br>service_role: true |
| `queue_sla_history` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | — | — | — |
| `reaper_alert_history` | enabled | authenticated: true<br>service_role: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | service_role: true | service_role: true | service_role: true |
| `reaper_alert_settings` | enabled | authenticated: public.has_role(auth.uid(), 'admin')<br>service_role: true | service_role: true | authenticated: public.has_role(auth.uid(), 'admin')<br>service_role: true | service_role: true |
| `retry_policy_advisories` | enabled | authenticated: (organization_id IS NULL AND public.has_role(auth.uid(), 'admin'::app_role)) OR (organization_id IS NOT NULL AND public.has_o | — | — | — |
| `robots_cache` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role)<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `role_permissions` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) |
| `sales_goal_progress` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `sales_goals` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `sales_goals_detailed` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `satisfaction_responses` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | — | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `satisfaction_stats` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `satisfaction_surveys` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') |
| `scheduled_report_runs` | enabled | authenticated: user_id = auth.uid()<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `scheduled_reports` | enabled | authenticated: user_id = auth.uid() and deleted_at is null<br>service_role: true | service_role: true<br>authenticated: user_id = auth.uid() AND public.is_org_member(organization_id, auth.uid()) | service_role: true<br>authenticated: user_id = auth.uid() AND ( organization_id IS NULL OR public.is_org_member(organization_id, auth.uid()) ) | service_role: true |
| `scrape_dead_letter` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `scrape_jobs` | enabled | service_role: true<br>authenticated: public.is_org_member(organization_id, auth.uid()) | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'scrape_jobs', 'create') | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'scrape_jobs', 'update') | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'scrape_jobs', 'delete') |
| `scrape_queue` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `scrape_results` | enabled | service_role: true<br>authenticated: is_org_member(organization_id, auth.uid()) | service_role: true<br>authenticated: is_org_member(organization_id, auth.uid()) | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'sdr'::app_role) | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role)<br>authenticated: (user_id = auth.uid()) |
| `scrape_worker_state` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role)<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `sla_alert_history` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | — | — | — |
| `sla_alert_settings` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: has_role(auth.uid(), 'admin'::app_role) |
| `sla_autotune_runs` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | — | — | — |
| `sla_snapshots` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role)<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `stakeholders` | enabled | service_role: true<br>authenticated: (is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL)) | service_role: true<br>authenticated: has_permission(organization_id, auth.uid(), 'stakeholders'::text, 'create'::text) | service_role: true<br>authenticated: has_permission(organization_id, auth.uid(), 'stakeholders'::text, 'update'::text) | service_role: true<br>authenticated: has_permission(organization_id, auth.uid(), 'stakeholders'::text, 'delete'::text) |
| `team_members` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | authenticated: public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role) and exists ( select 1 from public.teams t where  | — | authenticated: public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role) |
| `teams` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) and deleted_at is null | authenticated: public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role) | authenticated: public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role) |
| `user_roles` | enabled | authenticated: auth.uid() = user_id<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `v_extensions_audit` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_lusha_cache_stats` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_lux_enrichment_health` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_sec_definer_anon_grants` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `vault_cookie_alert_history` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | — | — | — |
| `vault_cookie_snapshots` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | — | — | — |
| `warmup_profiles` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true | authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>service_role: true |
| `web_scrape_dead_letter` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `web_scrape_queue` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `web_scrape_results` | enabled | authenticated: public.is_org_member(organization_id, auth.uid()) | — | — | — |
| `webhook_deliveries` | enabled | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin') | service_role: true | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | service_role: true |
| `webhooks` | enabled | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) AND deleted_at IS NULL<br>authenticated: deleted_at IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role) | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) | service_role: true<br>authenticated: has_org_role(organization_id, auth.uid(), 'admin'::app_role) |
| `workflow_run_events` | enabled | authenticated: public.is_org_member(organization_id, auth.uid())<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `workflow_runs` | enabled | service_role: true<br>authenticated: public.is_org_member(organization_id, auth.uid()) | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'sdr') | service_role: true<br>authenticated: public.has_org_role(organization_id, auth.uid(), 'admin')<br>authenticated: user_id = auth.uid() |
| `workflows` | enabled | service_role: true<br>authenticated: is_org_member(organization_id, auth.uid()) AND deleted_at IS NULL<br>authenticated: deleted_at IS NOT NULL AND ( public.has_permission(organization_id, auth.uid(), 'workflows', 'delete') OR public.has_org_role | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'workflows', 'create') | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'workflows', 'update') | service_role: true<br>authenticated: public.has_permission(organization_id, auth.uid(), 'workflows', 'delete') |

> `—` com RLS ligado = ninguém além de service_role. `sem RLS` = qualquer chave anon lê/escreve tudo.

## Onde o RLS é IGNORADO (service_role) — 415 arquivo(s)

- `docs/plano-execucao-2026-12-25/rollback/E149_volta.sql`
- `docs/resgate-bd-docker/9e7a70f208e9.sql`
- `e2e/dlq-web-smoke.spec.ts`
- `e2e/helpers/supabase.ts`
- `e2e/instagram-dlq-replay.spec.ts`
- `e2e/instagram-worker-smoke.spec.ts`
- `scripts/ai-context/cenarios.mjs`
- `scripts/ai-context/gerar.unit.mjs`
- `scripts/ci/seed-e2e-local.mjs`
- `scripts/gen-round24-preflight.ts`
- `scripts/regras_negocio/generate.py`
- `scripts/sql/check-api-publica-lixeira.sql`
- `scripts/sql/check-auth-gates.sql`
- `scripts/sql/check-chave-hubspot.sql`
- `scripts/sql/check-limpezas-arquivam.sql`
- `scripts/supabase_snapshot/snapshot.py`
- `src/components/lux/settings/AvatarUploader.tsx`
- `src/components/lux/settings/__tests__/RestosDeEmpresaApagadaCard.test.tsx`
- `src/hooks/__tests__/motivoDeFalhaAoReiniciar.test.ts`
- `src/hooks/useCircuitBreakers.ts`
- `src/integrations/supabase/withOrg.ts`
- `src/lib/api/workflows.ts`
- `src/lib/mcp/supabase.ts`
- `src/lib/reportarErro.ts`
- `src/lib/rlsRegistry.ts`
- `supabase/functions/_shared/__tests__/_shims/edge.ts`
- `supabase/functions/_shared/__tests__/cron-auth.test.ts`
- `supabase/functions/_shared/__tests__/lusha-credit-log.test.ts`
- `supabase/functions/_shared/__tests__/org-credit-budget.test.ts`
- `supabase/functions/_shared/__tests__/registrar-erro-da-edge.test.ts`
- `supabase/functions/_shared/__tests__/registro-de-pulo-do-relatorio.test.ts`
- `supabase/functions/_shared/acesso-cron-ou-admin.ts`
- `supabase/functions/_shared/apollo-cache.ts`
- `supabase/functions/_shared/aviso-por-push.ts`
- `supabase/functions/_shared/cron-auth.ts`
- `supabase/functions/_shared/lusha-credit-log.ts`
- `supabase/functions/_shared/org-credit-budget.ts`
- `supabase/functions/_shared/org-membership.ts`
- `supabase/functions/_shared/permissao-conta-email.ts`
- `supabase/functions/_shared/registrar-erro-da-edge.ts`
- `supabase/functions/_shared/registro-de-pulo-do-relatorio.ts`
- `supabase/functions/_shared/rlsTableRegistry.ts`
- `supabase/functions/_shared/scrape-results-save.ts`
- `supabase/functions/admin-list-companies/index.ts`
- `supabase/functions/ai-agent/index.ts`
- `supabase/functions/audit-stream-runner/index.ts`
- `supabase/functions/auth-rate-limit/index.ts`
- `supabase/functions/bi-embed/index.ts`
- `supabase/functions/calendar-sync/index.ts`
- `supabase/functions/campaign-dispatch/envio.ts`
- `supabase/functions/campaign-dispatch/index.ts`
- `supabase/functions/campaign-enqueue-recipients/index.ts`
- `supabase/functions/circuit-breaker-alerts/index.ts`
- `supabase/functions/cnpj-enrich-worker/index.ts`
- `supabase/functions/cnpj-enrich/index.ts`
- `supabase/functions/cnpj-settings-status/index.ts`
- `supabase/functions/conversation-intel/index.ts`
- `supabase/functions/dlq-alerts/index.ts`
- `supabase/functions/email-oauth-callback/index.ts`
- `supabase/functions/email-oauth-connect/index.ts`
- `supabase/functions/email-oauth-disconnect/index.ts`
- `supabase/functions/email-poll-replies/index.ts`
- `supabase/functions/email-unsubscribe/index.ts`
- `supabase/functions/email-writer-bulk/index.ts`
- `supabase/functions/error-report/__tests__/index.test.ts`
- `supabase/functions/error-report/index.ts`
- `supabase/functions/error-report/schema.ts`
- `supabase/functions/export-scrape-job/index.ts`
- `supabase/functions/extension-ingest/index.ts`
- `supabase/functions/gmaps-proxy/index.ts`
- `supabase/functions/health/__tests__/sonda-publica.test.ts`
- `supabase/functions/health/index.ts`
- `supabase/functions/hubspot-sync/__tests__/contatos-e-pull.test.ts`
- `supabase/functions/hubspot-sync/index.ts`
- `supabase/functions/instagram-connection-status/index.ts`
- `supabase/functions/instagram-dlq-replay/index.ts`
- `supabase/functions/instagram-enqueue/index.ts`
- `supabase/functions/instagram-worker-health/index.ts`
- `supabase/functions/instagram-worker/index.ts`
- `supabase/functions/lead-score-ai/index.ts`
- `supabase/functions/lusha-decision-makers/index.ts`
- `supabase/functions/lusha-reveal/index.ts`
- `supabase/functions/lusha-search/index.ts`
- `supabase/functions/mcp-query/index.ts`
- `supabase/functions/message-send/index.ts`
- `supabase/functions/news-signals-collect/index.ts`
- `supabase/functions/oracle-cookies-preflight/index.ts`
- `supabase/functions/oracle-enrich-contact/index.ts`
- `supabase/functions/oracle-pull-crm/index.ts`
- `supabase/functions/oracle-push-crm/index.ts`
- `supabase/functions/oracle-search-decisors/index.ts`
- `supabase/functions/org-violation-alerts/index.ts`
- `supabase/functions/pg-net-watchdog/index.ts`
- `supabase/functions/pipedrive-sync/index.ts`
- `supabase/functions/profile-avatar/index.ts`
- `supabase/functions/prune-job-exports/index.ts`
- `supabase/functions/public-api/index.ts`
- `supabase/functions/public-api/url-publica.ts`
- `supabase/functions/purge-soft-deleted/index.ts`
- `supabase/functions/push-send/index.ts`
- `supabase/functions/qa-ingest-run/index.ts`
- `supabase/functions/reaper-alerts/index.ts`
- `supabase/functions/retry-policy-tuner/index.ts`
- `supabase/functions/rls-tests/index.test.ts`
- `supabase/functions/rls-tests/index.ts`
- `supabase/functions/salesforce-sync/index.ts`
- `supabase/functions/scim/index.ts`
- `supabase/functions/scrape-queue-worker/index.ts`
- `supabase/functions/send-scheduled-reports/__tests__/escopo-e-disparo-manual.test.ts`
- `supabase/functions/send-scheduled-reports/index.ts`
- `supabase/functions/sla-alerts/index.ts`
- `supabase/functions/sla-auto-tune/index.ts`
- `supabase/functions/sync-espelho/index.ts`
- `supabase/functions/system-recovery-status/index.ts`
- `supabase/functions/technographics-detect/index.ts`
- `supabase/functions/track-click/index.ts`
- `supabase/functions/track-open/index.ts`
- `supabase/functions/vault-cookie-health/index.ts`
- `supabase/functions/web-dlq-replay/index.ts`
- `supabase/functions/web-scrape-discover/index.ts`
- `supabase/functions/web-scrape-enqueue/index.ts`
- `supabase/functions/web-scrape-extract/index.ts`
- `supabase/functions/web-scrape-worker/index.ts`
- `supabase/functions/webhook-dispatcher/index.ts`
- `supabase/functions/workflow-engine/execucao.ts`
- `supabase/functions/workflow-engine/index.ts`
- `supabase/migrations/20260403110010_c9ab9a50-e66a-4a26-8d13-3e3ab3902f23.sql`
- `supabase/migrations/20260403110751_e7e083e1-46e4-440e-a46f-840d9e368c64.sql`
- `supabase/migrations/20260403184426_736fd65b-d84a-4f85-ac2e-ecaf018ba617.sql`
- `supabase/migrations/20260422202021_d5f5a68d-778f-4f72-9c1e-9bdf9366b87f.sql`
- `supabase/migrations/20260422202642_9410556c-61fb-4602-976b-7856c033c13d.sql`
- `supabase/migrations/20260422203255_3b2aeb56-1914-4579-8d43-456aecec6dc6.sql`
- `supabase/migrations/20260423120419_d02ef035-594f-4c5b-91c8-a1d7606f1e38.sql`
- `supabase/migrations/20260423122818_177d2fb9-ab92-4aab-95c5-d80311308880.sql`
- `supabase/migrations/20260423125436_5dd91c24-c703-44bf-b049-32160029463e.sql`
- `supabase/migrations/20260423133137_5b637dfd-6a96-4239-a9a4-3a3711f01978.sql`
- `supabase/migrations/20260423150157_f57a14b6-3393-4672-abab-d38ffa1decb5.sql`
- `supabase/migrations/20260513143000_feature_flags_reconcile_para_flag_key.sql`
- `supabase/migrations/20260513164237_24ec468e-ca67-40db-a840-89690b09ca42.sql`
- `supabase/migrations/20260514211421_9d99a881-4a49-4c7b-94d9-11ff8b66f4c9.sql`
- `supabase/migrations/20260514211452_c31dffa4-ed7a-43fb-9896-a20421da8146.sql`
- `supabase/migrations/20260514211542_982362c3-0081-4604-a462-df6dc5649999.sql`
- `supabase/migrations/20260514211919_096ed609-61bf-4adc-a549-2931a1b631a7.sql`
- `supabase/migrations/20260521103730_7cf08e42-fb4b-4834-b09a-870cbbb23c6b.sql`
- `supabase/migrations/20260711153051_650d9a36-dbaf-4eb1-bef0-39d6d56d94d1.sql`
- `supabase/migrations/20260711164350_a039d6a7-9068-401a-b17e-eed3d3f33a10.sql`
- `supabase/migrations/20260711164411_5d966de7-799d-42df-932e-2d578b861a7e.sql`
- `supabase/migrations/20260711174027_42346d35-19a8-464a-a5ee-16dfa967d334.sql`
- `supabase/migrations/20260711174405_36f70b09-66dc-4d24-9239-c257fe089ffa.sql`
- `supabase/migrations/20260711175945_67e29e04-fe5c-4289-b936-b748b112dae5.sql`
- … +265 (lista completa em `context.json`)

## Funções SQL `SECURITY DEFINER` (rodam com privilégio do dono, ignoram RLS)

- `_dsar_pseudonymize`
- `_org_credit_used`
- `_pii_redact_jsonb`
- `aal2_quando_mfa_obrigatorio`
- `accept_org_invite`
- `admin_apagar_novidade`
- `admin_conceder_papel_global`
- `admin_listar_papeis_globais`
- `admin_mfa_policy`
- `admin_revogar_papel_global`
- `admin_salvar_novidade`
- `advance_recipient_step`
- `anexar_auditoria`
- `api_latency_percentiles`
- `api_latency_stats`
- `api_latency_trend`
- `api_org_quota`
- `apollo_cache_get`
- `apollo_cache_put`
- `apollo_rate_consume`
- `apollo_rate_disable`
- `apply_retry_advisory`
- `apply_sla_recommendation`
- `archive_cron_http_results`
- `assert_service_or_admin`
- `assert_service_or_platform_admin`
- `atualiza_taxa_da_sessao_do_contato`
- `atualiza_taxa_da_sessao_lusha`
- `audit_log_facets`
- `audit_stream_commit`
- `audit_stream_delete`
- `audit_stream_fetch`
- `audit_stream_is_service`
- `audit_stream_passphrase`
- `audit_stream_save`
- `audit_stream_secret`
- `audit_stream_set_active`
- `auditar_contato_lusha`
- `authenticate_api_key`
- `auto_tune_queue_slas`
- `calcular_ciclo_de_vida_empresa`
- `campaign_ab_stats`
- `campaign_step_stats`
- `can_access`
- `cancel_account_deletion`
- `capture_api_latency_snapshots`
- `capture_circuit_breaker_snapshots`
- `capture_db_health_snapshot`
- `capture_dlq_health_snapshots`
- `capture_instagram_dlq_health_snapshots`
- `capture_sla_snapshot`
- `capture_web_dlq_health_snapshots`
- `chamada_de_servico`
- `check_api_key_rate_limit`
- `check_auth_rate_limit`
- `check_auth_rate_limit_distinct_ips`
- `check_oracle_rate_limit`
- `check_org_credit_budget`
- `check_org_function_rate_limit`
- `claim_instagram_job`
- `claim_instagram_tasks`
- `claim_paused_workflow_run`
- `claim_scrape_tasks`
- `claim_web_scrape_tasks`
- `claim_workflow_run`
- `cnpj_claim_enrich_jobs`
- `cnpj_reserve_rate_slot`
- `company_analytics_summary`
- `company_growth_trend`
- `company_ipc_distribution`
- `company_sector_distribution`
- `company_source_distribution`
- `complete_scrape_task`
- `complete_web_scrape_task`
- `complete_workflow_step`
- `compute_deal_prediction`
- `compute_lead_score`
- `conciliar_tentativas_login`
- `consentimento_permite`
- `consume_warmup_slot`
- `contar_registros_do_membro`
- `count_audit_logs`
- `count_recent_org_violations`
- `create_default_deal_stages`
- `create_dsar_request`
- `cron_http_resumo`
- `dashboard_sparklines`
- `decide_ab_winner`
- `default_org_for_current_user`
- `default_sla_seconds`
- `defer_scrape_task`
- `defer_web_scrape_task`
- `dismiss_next_best_action`
- `dismiss_retry_advisory`
- `dlq_health_metrics`
- `dlq_health_trend`
- `dlq_purge_stale_network_errors`
- `dlq_top_reasons`
- `dsar_sla_alerts`
- `duplicate_email_template`
- `enfileirar_evento_execucao`
- `enqueue_scrape_task`
- `enqueue_webhook_event`
- `erase_subject_data`
- `evaluate_api_latency_alerts`
- `evaluate_circuit_breaker_alerts`
- `evaluate_dlq_alerts`
- `evaluate_org_violation_alerts`
- `evaluate_partition_policies`
- `evaluate_vault_cookie_alerts`
- `excluir_workspace`
- `export_audit_logs`
- `export_subject_data`
- `exposicao_de_visitante`
- `fail_scrape_task`
- `fail_web_scrape_task`
- `fail_workflow_step`
- `finish_workflow_run`
- `fn_lusha_contact_mark_cache_hit`
- `fn_lux_cache_stats`
- `fn_lux_enrichment_gate`
- `fn_lux_save_enriched_contact`
- `fn_web_scrape_regression_check`
- `fulfill_dsar_request`
- `garante_org_existente_no_log`
- `generate_scim_token`
- `get_dashboard_stats`
- `get_hubspot_api_key`
- `get_my_ip_access`
- `get_my_ip_status`
- `get_public_status`
- `get_public_uptime`
- `get_sector_summary`
- `get_survey_by_token`
- `get_warmup_slot`
- `guard_soft_delete_apenas_admin`
- `handle_new_organization`
- `handle_new_user`
- `has_org_role`
- `has_permission`
- `has_role`
- `heartbeat_workflow_run`
- `ip_blocked_org`
- `is_ip_allowed`
- `is_org_member`
- `is_places_api_new_enabled`
- `is_service_role`
- `lead_score_amostra`
- `lead_score_bruto`
- `lead_score_bruto_stakeholder`
- `lead_score_com_modelo`
- `lead_score_features`
- `lead_score_modelo_ativo`
- `limpar_restos_de_empresa_apagada`
- `list_dsar_requests`
- `list_my_sessions`
- `list_next_best_actions`
- `list_pii_rules`
- `lixeira_excluir_definitivo`
- `lixeira_listar`
- `lixeira_restaurar`
- `log_audit_event`
- `log_audit_event_safe`
- `log_automation_event`
- `log_deal_stage_change`
- `log_queue_sla_change`
- `mark_email_template_used`
- `message_channel_passphrase`
- `message_channel_save`
- `message_channel_secret`
- `minha_quota_api`
- `my_account_deletion_request`
- `my_deletion_dsar_status`
- `notificar_tarefas_vencidas`
- `notify_on_enrichment`
- `notify_on_workflow_complete`
- `org_cnpj_auto_enrich`
- `org_credit_budget_status`
- `org_member_last_ips`
- `org_mfa_policy`
- `organizacao_para_aviso`
- `pg_catalog_rls_tables`
- `pg_columns_for_insert`
- `pg_net_health`
- `pg_net_watchdog_should_notify`
- `pg_net_watchdog_try_lock`
- `pii_active_rules`
- `pii_redact_jsonb`
- `pii_redact_text`
- `pii_scan`
- `pode_ver_registro`
- `prevent_user_id_change`
- `process_due_account_deletions`
- `propaga_soft_delete_stakeholders`
- `prune_api_latency_snapshots`
- `prune_api_request_logs`
- `prune_audit_logs`
- `prune_auth_rate_limits`
- `prune_automation_execution_logs`
- `prune_campaign_events`
- `prune_circuit_breaker_snapshots`
- `prune_client_error_reports`
- `prune_cron_job_run_details`
- `prune_db_health_snapshots`
- `prune_dlq_health_snapshots`
- `prune_email_sync_log`
- `prune_health_checks`
- `prune_pg_net_health_snapshots`
- `prune_qa_reaper_runs`
- `prune_rate_limit_windows`
- `prune_scheduled_report_runs`
- `public_api_event_stream_espelhar`
- `public_api_evento_assinatura`
- `public_api_evento_desassinatura`
- `public_api_evento_disparar_teste`
- `public_api_eventos_zapier`
- `public_api_events`
- `public_api_list`
- `public_api_me`
- `purge_dead_letter`
- `purge_soft_deleted`
- `quer_notificacao`
- `read_audit_logs_safe`
- `read_client_error_summary`
- `read_login_attempts`
- `reap_stuck_campaign_messages`
- `reap_stuck_queue_tasks`
- `reatribuir_registros`
- `recalcular_ciclo_de_vida_empresa`
- `recalcular_ciclo_de_vida_todas`
- `recontar_reunioes_campanha`
- `record_campaign_event`
- `record_campaign_reply`
- `record_org_violation`
- `record_places_api_call`
- `record_vault_cookie_snapshots`
- `reenfileirar_enriquecimento`
- `refresh_deal_prediction`
- `refresh_lead_score`
- `refresh_next_best_actions`
- `refresh_org_scores`
- `registrar_reuniao_campanha`
- `registrar_tentativa_login`
- `replay_dead_letter`
- `replay_dead_letter_batch`
- `replay_instagram_dead_letter_batch`
- `replay_web_dead_letter_batch`
- `request_account_deletion`
- `require_lost_reason_on_loss`
- `reset_circuit_breaker`
- `resolve_bi_embed_token`
- `restos_de_empresa_apagada`
- `revoke_my_session`
- `revoke_other_sessions`
- `rollback_retry_advisory`
- `run_readonly_query`
- `seed_default_lost_reasons`
- `seed_role_permissions`
- `set_deal_closed_at`
- `set_deal_closed_at_insert`
- `set_org_cnpj_auto_enrich`
- `set_org_credit_budget`
- `set_org_mfa_required`
- `set_pii_rule`
- `set_places_api_new_flag`
- `set_require_admin_mfa_flag`
- `sistema_saude_atual`
- `sla_autotune_blocked_streaks`
- `sla_compliance_stats`
- `sla_recommendations`
- `submit_survey_response`
- `sync_suppression_from_recipient`
- `system_recovery_health`
- `touch_api_key`
- `touch_last_known_ip`
- `transferir_propriedade`
- `treinar_lead_score_modelo`
- `trg_companies_ciclo_de_vida`
- `trg_companies_score_ciclo_de_vida`
- `trg_deal_ciclo_de_vida`
- `trg_recipient_ciclo_de_vida`
- `trg_reuniao_campanha`
- `trg_scrape_job_webhook`
- `trg_workflow_run_webhook`
- `validate_deal_stage_transition`
- `verificar_crons_parados`
- `verify_api_key`
- `verify_scim_token`
- `web_dlq_health_metrics`
- `worker_report_batch`
- `worker_should_run`
- `workflow_run_aguardando`

## Edge functions públicas (sem JWT — qualquer um chama)

- `cnpj-enrich-worker`
- `qa-ingest-run`
- `admin-list-companies`
- `track-open`
- `track-click`
- `email-unsubscribe`
- `public-api`
- `email-oauth-callback`
- `message-send`
- `mcp`
- `send-scheduled-reports`
- `scim`
- `audit-stream-runner`
- `hubspot-sync`
- `salesforce-sync`
- `pipedrive-sync`
- `sync-espelho`
- `campaign-dispatch`
- `campaign-enqueue-recipients`
- `circuit-breaker-alerts`
- `dlq-alerts`
- `email-poll-replies`
- `calendar-sync`
- `gmaps-proxy`
- `pg-net-watchdog`
- `prune-job-exports`
- `purge-soft-deleted`
- `push-send`
- `reaper-alerts`
- `retry-policy-tuner`
- `scrape-queue-worker`
- `sla-alerts`
- `sla-auto-tune`
- `vault-cookie-health`
- `web-scrape-worker`
- `extension-ingest`
- `bi-embed`
- `web-scrape-enqueue`
- `web-scrape-discover`

## Rotas protegidas no front

| Rota | Guard | Roles | Arquivo |
|---|---|---|---|
| / | ProtectedRoute |  | `src/App.tsx` |
| /admin/companies | ProtectedRoute |  | `src/App.tsx` |
| /admin/plataforma | ProtectedRoute |  | `src/App.tsx` |
| /app | ProtectedRoute |  | `scripts/ai-context/gerar.unit.mjs` |
| /login | PublicRoute |  | `src/App.tsx` |
| /monitoring | ProtectedRoute |  | `src/App.tsx` |
| /settings/cnpj | ProtectedRoute |  | `src/App.tsx` |

Guards usados: AdminRoute, Protected, ProtectedRoute, PublicRoute

Middleware matcher (Next.js): nenhum

## Grants / Revokes (agrupados por role e privilégio)

| Ação | Para/De | Privilégios | Objetos |
|---|---|---|---|
| grant | anon | execute | `get_survey_by_token`, `submit_survey_response`, `get_survey_by_token`, `submit_survey_response`, `get_public_status`, `get_public_uptime`, `get_survey_by_token`, `submit_survey_response`, `get_public_status`, `get_public_uptime`, `get_survey_by_token`, `submit_survey_response` |
| grant | anon, authenticated | execute | `get_public_status`, `get_public_uptime`, `get_public_status`, `get_public_uptime`, `get_public_status`, `get_public_uptime`, `get_survey_by_token`, `submit_survey_response`, `get_public_status`, `get_public_uptime`, `get_survey_by_token`, `submit_survey_response`, `get_public_status`, `get_public_uptime`, `get_survey_by_token` … +2 |
| grant | authenticated | execute | `get_sector_summary`, `get_dashboard_stats`, `campaign_ab_stats`, `decide_ab_winner`, `accept_org_invite`, `get_dashboard_stats`, `get_sector_summary`, `campaign_ab_stats`, `create_default_deal_stages`, `pg_catalog_rls_tables`, `pg_columns_for_insert`, `evaluate_partition_policies`, `log_automation_event`, `replay_dead_letter_batch`, `reset_circuit_breaker` … +264 |
| grant | authenticated | insert, update | `circuit_breaker_alert_settings` |
| grant | authenticated | insert, update, delete | `role_permissions`, `warmup_profiles` |
| grant | authenticated | select | `db_health_snapshots`, `scrape_queue`, `scrape_dead_letter`, `dlq_health_snapshots`, `dlq_alert_history`, `api_latency_snapshots`, `api_latency_alert_history`, `lusha_credit_usage_log`, `lusha_credit_usage_log`, `oracle_rate_limits`, `oracle_v2_health`, `circuit_breaker_snapshots`, `circuit_breaker_alert_settings`, `circuit_breaker_alert_history`, `vault_cookie_snapshots` … +59 |
| grant | authenticated | select, insert | `automation_execution_logs`, `instagram_scrape_results`, `cnpj_enrich_queue`, `consent_records` |
| grant | authenticated | select, insert, delete | `satisfaction_responses`, `team_members` |
| grant | authenticated | select, insert, update | `data_subject_requests`, `job_exports` |
| grant | authenticated | select, insert, update, delete | `email_suppressions`, `partition_policies`, `partition_advisories`, `dlq_alert_settings`, `api_latency_alert_settings`, `lusha_dm_search_history`, `lusha_contacts`, `lusha_search_sessions`, `org_scrape_rate_limits`, `company_reviews`, `org_proxies`, `instagram_scrape_queue`, `sla_alert_settings`, `lead_scores`, `dashboard_layouts` … +18 |
| grant | authenticated | select, update | `retry_policy_advisories`, `reaper_alert_settings` |
| grant | authenticated, service_role | execute | `pg_columns_for_insert`, `decide_ab_winner`, `has_role`, `has_org_role`, `is_org_member`, `default_org_for_current_user`, `capture_db_health_snapshot`, `enqueue_scrape_task`, `replay_dead_letter`, `purge_dead_letter`, `dlq_health_metrics`, `api_latency_stats`, `api_latency_trend`, `capture_circuit_breaker_snapshots`, `evaluate_circuit_breaker_alerts` … +99 |
| grant | authenticated, service_role | select | `oracle_v2_health`, `v_sec_definer_anon_grants`, `v_extensions_audit` |
| grant | authenticated, service_role, anon | execute | `default_sla_seconds` |
| grant | mcp_leitor | select | `public` |
| grant | service_role | all | `email_suppressions`, `db_health_snapshots`, `scrape_queue`, `scrape_dead_letter`, `partition_policies`, `partition_advisories`, `automation_execution_logs`, `dlq_health_snapshots`, `dlq_alert_settings`, `dlq_alert_history`, `api_latency_snapshots`, `api_latency_alert_settings`, `api_latency_alert_history`, `lusha_dm_search_history`, `lusha_contacts` … +91 |
| grant | service_role | execute | `pg_catalog_rls_tables`, `get_sector_summary`, `purge_soft_deleted`, `advance_recipient_step`, `advance_recipient_step`, `campaign_ab_stats`, `decide_ab_winner`, `enqueue_webhook_event`, `evaluate_org_violation_alerts`, `advance_recipient_step`, `count_recent_org_violations`, `create_default_deal_stages`, `pg_catalog_rls_tables`, `pg_columns_for_insert`, `prune_auth_rate_limits` … +172 |
| grant | service_role | select | `oracle_v2_health`, `deal_lost_reason_stats`, `sales_goal_progress`, `sales_goals_detailed`, `org_leaderboard`, `satisfaction_stats`, `email_template_stats`, `cron_http_archive`, `cron_job_esperado`, `login_attempts`, `indicadores_360_chaves`, `arquivo_de_linhas`, `arquivo_de_comandos` |
| grant | service_role | select, insert, delete | `cron_http_pedidos` |
| grant | service_role | select, insert, update, delete | `auth_rate_limits` |
| grant | service_role | usage, select | `public_api_event_stream_seq_seq` |
| revoke | PUBLIC | all | `capture_db_health_snapshot`, `enqueue_scrape_task`, `claim_scrape_tasks`, `complete_scrape_task`, `fail_scrape_task`, `replay_dead_letter`, `evaluate_partition_policies`, `log_automation_event`, `reset_circuit_breaker`, `capture_circuit_breaker_snapshots`, `evaluate_circuit_breaker_alerts`, `record_vault_cookie_snapshots`, `evaluate_vault_cookie_alerts`, `claim_instagram_tasks`, `replay_instagram_dead_letter_batch` … +28 |
| revoke | PUBLIC | execute | `get_sector_summary`, `get_dashboard_stats`, `enqueue_webhook_event`, `handle_new_organization`, `handle_new_user`, `log_audit_event`, `log_deal_stage_change`, `notify_on_enrichment`, `notify_on_workflow_complete`, `prevent_user_id_change`, `process_audit_log`, `sync_suppression_from_recipient`, `advance_recipient_step`, `count_recent_org_violations`, `create_default_deal_stages` … +23 |
| revoke | PUBLIC, anon | all | `replay_dead_letter_batch`, `purge_dead_letter`, `dlq_health_metrics`, `api_latency_trend`, `capture_api_latency_snapshots`, `evaluate_api_latency_alerts`, `prune_api_latency_snapshots`, `worker_should_run`, `worker_report_batch`, `dlq_top_reasons`, `api_latency_percentiles`, `apply_retry_advisory`, `rollback_retry_advisory`, `enrichment_funnel_counts`, `sla_deadline` … +45 |
| revoke | PUBLIC, anon | execute | `get_sector_summary`, `campaign_ab_stats`, `record_org_violation`, `handle_new_user`, `handle_new_organization`, `log_audit_event`, `log_audit_event_safe`, `log_deal_stage_change`, `log_queue_sla_change`, `notify_on_enrichment`, `notify_on_workflow_complete`, `prevent_user_id_change`, `require_lost_reason_on_loss`, `set_deal_closed_at`, `set_deal_closed_at_insert` … +22 |
| revoke | PUBLIC, anon, authenticated | all | `pg_catalog_rls_tables`, `defer_scrape_task`, `dlq_purge_stale_network_errors`, `record_places_api_call`, `claim_web_scrape_tasks`, `complete_web_scrape_task`, `fail_web_scrape_task`, `defer_web_scrape_task`, `prune_api_request_logs`, `prune_audit_logs`, `prune_automation_execution_logs`, `prune_campaign_events`, `prune_email_sync_log`, `worker_report_batch`, `worker_should_run` … +42 |
| revoke | PUBLIC, anon, authenticated | execute | `purge_soft_deleted`, `advance_recipient_step`, `decide_ab_winner`, `replay_web_dead_letter_batch`, `web_dlq_health_metrics`, `api_latency_percentiles`, `dlq_top_reasons`, `prune_pg_net_health_snapshots`, `pg_net_watchdog_should_notify`, `pg_net_watchdog_try_lock`, `system_recovery_health`, `normal_two_sided_p`, `ab_two_proportion_test`, `decide_ab_winner`, `record_campaign_event` … +30 |
| revoke | PUBLIC, authenticated, anon | execute | `check_oracle_rate_limit`, `check_api_key_rate_limit`, `authenticate_api_key`, `public_api_me`, `public_api_events`, `public_api_list`, `authenticate_api_key`, `public_api_list`, `public_api_list`, `check_org_function_rate_limit`, `public_api_eventos_zapier`, `public_api_url_publica`, `public_api_evento_assinatura`, `public_api_evento_desassinatura`, `public_api_evento_disparar_teste` … +4 |
| revoke | anon | all | `v_sec_definer_anon_grants`, `v_extensions_audit`, `replay_instagram_dead_letter_batch`, `incidents`, `replay_web_dead_letter_batch`, `replay_instagram_dead_letter_batch`, `export_audit_logs`, `count_audit_logs`, `audit_log_facets`, `read_audit_logs_safe`, `get_hubspot_api_key`, `incidents`, `current_request_ip`, `ip_blocked_org`, `read_client_error_summary` … +20 |
| revoke | anon | execute | `get_dashboard_stats`, `accept_org_invite`, `get_dashboard_stats`, `get_sector_summary`, `campaign_ab_stats`, `decide_ab_winner`, `has_role`, `has_org_role`, `is_org_member`, `default_org_for_current_user`, `api_latency_stats`, `reset_circuit_breaker`, `evaluate_partition_policies`, `enqueue_scrape_task`, `replay_dead_letter` … +20 |
| revoke | anon | insert, update, delete, truncate | `auth_rate_limits` |
| revoke | anon | select | `health_checks`, `api_rate_limits`, `bulk_imports`, `campaign_meetings`, `campaign_warmup_state`, `changelog_entries`, `company_lifecycle_history`, `dashboard_layouts`, `data_subject_requests`, `deal_lost_reasons`, `deal_predictions`, `email_templates`, `enrichment_provider_pricing`, `enrichment_provider_runs`, `ip_allowlist` … +14 |
| revoke | anon | select, insert, update | `email_accounts` |
| revoke | anon, PUBLIC | all | `push_subscriptions`, `bi_embed_tokens` |
| revoke | anon, PUBLIC | execute | `aal2_quando_mfa_obrigatorio` |
| revoke | anon, authenticated | all | `qa_ingest_tokens`, `cron_http_archive`, `cron_job_esperado`, `prune_db_health_snapshots`, `prune_circuit_breaker_snapshots`, `lixeira_tabela_permitida`, `purge_soft_deleted`, `lixeira_tabela_permitida`, `lixeira_tabela_permitida`, `indicadores_360_chaves` |
| revoke | anon, authenticated | execute | `enqueue_webhook_event`, `evaluate_org_violation_alerts`, `handle_new_organization`, `handle_new_user`, `log_audit_event`, `log_deal_stage_change`, `notify_on_enrichment`, `notify_on_workflow_complete`, `prevent_user_id_change`, `process_audit_log`, `sync_suppression_from_recipient`, `advance_recipient_step`, `count_recent_org_violations`, `create_default_deal_stages`, `pg_catalog_rls_tables` … +18 |
| revoke | anon, authenticated | insert, update, delete | `campaign_meetings` |
| revoke | anon, authenticated, PUBLIC | all | `resolve_bi_embed_token` |
| revoke | anon, authenticated, PUBLIC | execute | `public` |
| revoke | anon, public | all | `message_channels`, `message_logs`, `message_channel_save`, `message_channel_secret`, `audit_log_streams`, `audit_log_stream_deliveries`, `audit_stream_save`, `audit_stream_set_active`, `audit_stream_delete` |
| revoke | anon, public, authenticated | all | `message_channel_passphrase`, `audit_stream_passphrase`, `audit_stream_is_service`, `audit_stream_fetch`, `audit_stream_commit`, `audit_stream_secret` |
| revoke | authenticated | all | `replay_instagram_dead_letter_batch`, `replay_web_dead_letter_batch`, `replay_instagram_dead_letter_batch`, `reenfileirar_enriquecimento`, `guard_dono_da_organizacao`, `lux_preenche_organizacao_da_linha_pai` |
| revoke | authenticated | execute | `pg_columns_for_insert`, `pg_catalog_rls_tables`, `evaluate_org_violation_alerts`, `assert_service_or_admin` |
| revoke | authenticated | insert, update, delete | `campaign_warmup_state`, `workflow_run_events`, `health_checks` |
| revoke | authenticated | select, insert, update | `email_accounts` |
| revoke | authenticated | update, delete | `audit_logs` |
| revoke | authenticated, anon | select, insert, update | `email_accounts`, `email_accounts` |
| revoke | public | all | `cnpj_reserve_rate_slot`, `cnpj_claim_enrich_jobs`, `apply_sla_recommendation`, `auto_tune_queue_slas`, `log_queue_sla_change`, `auto_tune_queue_slas`, `is_ip_allowed`, `get_my_ip_status`, `touch_last_known_ip`, `list_my_sessions`, `revoke_my_session`, `revoke_other_sessions`, `export_audit_logs`, `count_audit_logs`, `audit_log_facets` … +50 |
| revoke | public | execute | `get_survey_by_token`, `submit_survey_response`, `get_public_status`, `get_public_uptime`, `prevent_workflow_run_events_update`, `claim_workflow_run`, `heartbeat_workflow_run`, `complete_workflow_step`, `fail_workflow_step`, `finish_workflow_run`, `get_survey_by_token`, `submit_survey_response`, `pode_ver_registro`, `deal_visivel` |
| revoke | public, anon | all | `compute_lead_score`, `compute_deal_prediction`, `refresh_lead_score`, `refresh_deal_prediction`, `refresh_org_scores`, `can_access`, `company_analytics_summary`, `company_growth_trend`, `company_ipc_distribution`, `company_source_distribution`, `company_sector_distribution`, `has_org_role`, `is_org_member`, `has_role`, `get_my_ip_access` … +33 |
| revoke | public, anon, authenticated | all | `update_updated_at_column`, `handle_updated_at`, `update_automation_steps_updated_at`, `increment_version`, `validate_ipc_score`, `normalize_suppression_email`, `cleanup_old_idempotency_keys`, `handle_new_organization`, `handle_new_user`, `enqueue_webhook_event`, `log_audit_event`, `process_audit_log`, `notify_on_workflow_complete`, `notify_on_enrichment`, `prevent_user_id_change` … +39 |
| revoke | public, anon, authenticated, service_role | all | `chamar_edge` |

## Riscos de acesso detectados

| Tabela | Problema | Arquivos |
|---|---|---|
| `audit_log_streams` | front faz UPDATE mas nenhuma política RLS permite UPDATE → vai falhar/retornar vazio para usuários | `src/hooks/useAuditLogStreams.ts` |
| `cnpj_enrich_cache` | RLS ligado sem nenhuma política → só service_role acessa |  |
| `cnpj_enrich_rate_state` | RLS ligado sem nenhuma política → só service_role acessa |  |
| `consentimento_atual` | acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useConsentimento.ts` |
| `deal_lost_reason_stats` | acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useLostReasons.ts` |
| `email_template_stats` | acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useEmailTemplates.ts` |
| `oauth_state_nonces` | RLS ligado sem nenhuma política → só service_role acessa |  |
| `org_leaderboard` | acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useLeaderboard.ts` |
| `qa_ingest_tokens` | RLS ligado sem nenhuma política → só service_role acessa |  |
| `sales_goals_detailed` | acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useSalesGoals.ts` |
| `satisfaction_stats` | acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useSatisfaction.ts` |

## Multi-tenancy

- Chave de tenant: **`organization_id`** presente em 115 tabela(s): `companies`, `scrape_jobs`, `scrape_results`, `ipc_config`, `workflows`, `workflow_runs`, `stakeholders`, `notifications`, `intent_signals`, `campaigns`, `agent_chat_messages`, `organization_members`, `organization_invites`, `audit_logs`, `deal_stages`, `deals`, `deal_activities`, `deal_tasks`, `api_keys`, `webhooks`, `webhook_deliveries`, `campaign_recipients`, `campaign_events`, `email_accounts`, `campaign_messages`, `campaign_replies`, `api_request_logs`, `email_sync_log`, `oauth_sandbox_snapshots`, `org_violation_alert_settings`, `org_violation_alerts`, `idempotency_keys`, `feature_flags`, `automation_alerts`, `job_exports`, `automation_steps`, `email_suppressions`, `scrape_queue`, `scrape_dead_letter`, `automation_execution_logs`, `dlq_health_snapshots`, `dlq_alert_settings`, `dlq_alert_history`, `api_latency_snapshots`, `api_latency_alert_settings`, `api_latency_alert_history`, `lusha_dm_search_history`, `lusha_contacts`, `lusha_credit_usage_log`, `lusha_search_sessions`, `oracle_rate_limits`, `org_scrape_rate_limits`, `company_reviews`, `org_proxies`, `places_api_usage`, `retry_policy_advisories`, `org_retry_policies`, `web_scrape_queue`, `web_scrape_results`, `web_scrape_dead_letter`, `instagram_scrape_queue`, `instagram_scrape_results`, `instagram_scrape_dead_letter`, `lead_scores`, `dashboard_layouts`, `deal_predictions`, `scheduled_reports`, `bulk_imports`, `role_permissions`, `deal_lost_reasons`, `sales_goals`, `satisfaction_surveys`, `satisfaction_responses`, `email_templates`, `incidents`, `ip_allowlist`, `data_subject_requests`, `pii_redaction_rules`, `next_best_actions`, `warmup_profiles`, `campaign_warmup_state`, `workflow_run_events`, `org_integrations`, `api_org_rate_limits`, `oauth_state_nonces`, `org_credit_budgets`, `client_error_reports`, `company_score_history`, `company_lifecycle_history`, `campaign_meetings`, `lead_score_models`, `enrichment_provider_pricing`, `enrichment_provider_runs`, `push_subscriptions`, `teams`, `team_members`, `message_channels`, `message_logs`, `bi_embed_tokens`, `audit_log_streams`, `audit_log_stream_deliveries`, `consent_records`, `deal_task_calendar_links`, `public_api_event_stream`, `organizations_deleted_audit`, `consentimento_atual`, `deal_lost_reason_stats`, `org_leaderboard`, `sales_goal_progress`, `sales_goals_detailed`, `satisfaction_stats`, `email_template_stats`, `oracle_v2_health`, `v_lusha_cache_stats`, `v_lux_enrichment_health`
- Cobertura: 68% das tabelas. Tabelas SEM a chave (verificar isolamento): `health_checks`, `circuit_breakers`, `auth_rate_limits`, `db_health_snapshots`, `partition_policies`, `partition_advisories`, `circuit_breaker_snapshots`, `circuit_breaker_alert_history`, `vault_cookie_snapshots`, `vault_cookie_alert_history`, `scrape_worker_state`, `robots_cache`, `pg_net_health_snapshots`, `qa_test_runs`, `qa_reaper_runs`, `reaper_alert_history`, `sla_alert_history`, `sla_snapshots`, `cnpj_enrich_cache`, `cnpj_enrich_rate_state`, `cnpj_enrich_queue`, `queue_sla_defaults`, `queue_sla_history`, `sla_autotune_runs`, `apollo_search_cache`, `apollo_rate_state`, `api_rate_limits`, `scheduled_report_runs`, `qa_ingest_tokens`, `cron_http_archive`, `cron_job_esperado`, `account_deletion_requests`, `org_function_rate_limits`, `mirror_origins`, `mirror_suppliers`, `mirror_carriers`, `mirror_contacts`, `mirror_employees`, `cron_http_pedidos`, `indicadores_360_chaves`, `arquivo_de_comandos`, `arquivo_de_linhas`, `v_sec_definer_anon_grants`

## Soft delete (registros 'apagados' continuam na tabela — filtre!)

| Tabela | Coluna |
|---|---|
| `companies` | `deleted_at` |
| `ipc_config` | `is_active` |
| `workflows` | `deleted_at` |
| `stakeholders` | `deleted_at` |
| `campaigns` | `deleted_at` |
| `organization_members` | `deleted_at` |
| `deals` | `deleted_at` |
| `api_keys` | `active` |
| `api_keys` | `deleted_at` |
| `webhooks` | `active` |
| `webhooks` | `deleted_at` |
| `email_accounts` | `active` |
| `email_accounts` | `deleted_at` |
| `automation_alerts` | `is_active` |
| `email_suppressions` | `deleted_at` |
| `org_proxies` | `is_active` |
| `scheduled_reports` | `active` |
| `scheduled_reports` | `deleted_at` |
| `deal_lost_reasons` | `active` |
| `satisfaction_surveys` | `active` |
| `email_templates` | `deleted_at` |
| `incidents` | `deleted_at` |
| `cron_http_archive` | `archived_at` |
| `cron_job_esperado` | `ativo` |
| `mirror_suppliers` | `removed_at` |
| `mirror_carriers` | `removed_at` |
| `mirror_contacts` | `removed_at` |
| `mirror_employees` | `removed_at` |
| `lead_score_models` | `ativo` |
| `teams` | `deleted_at` |
| `message_channels` | `is_active` |
| `message_channels` | `deleted_at` |
| `bi_embed_tokens` | `active` |
| `bi_embed_tokens` | `deleted_at` |
| `audit_log_streams` | `is_active` |
| `plans` | `ativo` |
| `indicadores_360_chaves` | `ativo` |
| `satisfaction_stats` | `active` |

## Auditoria (colunas de rastreio)

| Tabela | Colunas |
|---|---|
| `companies` | `created_at`, `updated_at` |
| `scrape_jobs` | `created_at`, `updated_at` |
| `scrape_results` | `created_at` |
| `ipc_config` | `created_at`, `updated_at` |
| `workflows` | `created_at`, `updated_at` |
| `workflow_runs` | `created_at` |
| `stakeholders` | `created_at`, `updated_at` |
| `profiles` | `created_at`, `updated_at` |
| `notifications` | `created_at` |
| `intent_signals` | `created_at` |
| `campaigns` | `created_at`, `updated_at` |
| `agent_chat_messages` | `created_at` |
| `organizations` | `created_at`, `updated_at` |
| `organization_members` | `created_at` |
| `organization_invites` | `created_at`, `created_by` |
| `audit_logs` | `created_at` |
| `deal_stages` | `created_at`, `updated_at` |
| `deals` | `created_at`, `updated_at` |
| `deal_activities` | `created_at` |
| `deal_tasks` | `created_at`, `updated_at` |
| `api_keys` | `created_at` |
| `webhooks` | `created_at`, `updated_at` |
| `webhook_deliveries` | `created_at` |
| `campaign_recipients` | `created_at`, `updated_at` |
| `email_accounts` | `created_at`, `updated_at` |
| `campaign_messages` | `created_at` |
| `campaign_replies` | `created_at` |
| `api_request_logs` | `created_at` |
| `email_sync_log` | `created_at` |
| `oauth_sandbox_snapshots` | `created_at` |
| `org_violation_alert_settings` | `updated_at`, `updated_by` |
| `idempotency_keys` | `created_at` |
| `feature_flags` | `created_at`, `updated_at` |
| `auth_rate_limits` | `created_at`, `updated_at` |
| `automation_alerts` | `created_at`, `updated_at` |
| `job_exports` | `created_at` |
| `automation_steps` | `created_at`, `updated_at` |
| `email_suppressions` | `created_at`, `updated_at` |
| `scrape_queue` | `created_at`, `updated_at` |
| `scrape_dead_letter` | `created_at` |
| `partition_policies` | `created_at`, `updated_at` |
| `partition_advisories` | `created_at` |
| `automation_execution_logs` | `created_at` |
| `dlq_alert_settings` | `created_at`, `updated_at` |
| `api_latency_alert_settings` | `updated_at` |
| `api_latency_alert_history` | `created_at` |
| `lusha_dm_search_history` | `created_at`, `updated_at` |
| `lusha_contacts` | `created_at`, `updated_at` |
| `lusha_credit_usage_log` | `created_at` |
| `lusha_search_sessions` | `created_at`, `updated_at` |
| `oracle_rate_limits` | `created_at`, `updated_at` |
| `circuit_breaker_alert_settings` | `created_at`, `updated_at` |
| `scrape_worker_state` | `updated_at` |
| `org_scrape_rate_limits` | `created_at`, `updated_at` |
| `company_reviews` | `created_at` |
| `org_proxies` | `created_at`, `updated_at` |
| `places_api_usage` | `created_at`, `updated_at` |
| `retry_policy_advisories` | `created_at` |
| `org_retry_policies` | `updated_at`, `updated_by` |
| `web_scrape_queue` | `created_at`, `updated_at` |
| `web_scrape_results` | `created_at` |
| `web_scrape_dead_letter` | `created_at` |
| `pg_net_health_snapshots` | `created_at` |
| `instagram_scrape_queue` | `created_at`, `created_by`, `updated_at` |
| `instagram_scrape_results` | `created_at` |
| `instagram_scrape_dead_letter` | `created_at` |
| `qa_test_runs` | `created_at` |
| `reaper_alert_settings` | `created_at`, `updated_at` |
| `sla_alert_settings` | `created_at`, `updated_at` |
| `cnpj_enrich_rate_state` | `updated_at` |
| `cnpj_enrich_queue` | `created_at`, `updated_at` |
| `queue_sla_defaults` | `created_at`, `updated_at` |
| `queue_sla_history` | `created_at` |
| `sla_autotune_runs` | `created_at` |
| `apollo_rate_state` | `updated_at` |
| `api_rate_limits` | `created_at`, `updated_at` |
| `lead_scores` | `created_at`, `updated_at` |
| `dashboard_layouts` | `created_at`, `updated_at` |
| `deal_predictions` | `created_at`, `updated_at` |
| `changelog_entries` | `created_at` |
| `scheduled_reports` | `created_at`, `updated_at` |
| `scheduled_report_runs` | `created_at` |
| `bulk_imports` | `created_at` |
| `role_permissions` | `created_at`, `updated_at` |
| `deal_lost_reasons` | `created_at`, `updated_at` |
| `sales_goals` | `created_at`, `created_by`, `updated_at` |
| `satisfaction_surveys` | `created_at`, `created_by`, `updated_at` |
| `satisfaction_responses` | `created_at` |
| `email_templates` | `created_at`, `updated_at` |
| `incidents` | `created_at`, `updated_at` |
| `ip_allowlist` | `created_at`, `created_by`, `updated_at` |
| `data_subject_requests` | `created_at`, `updated_at` |
| `pii_redaction_rules` | `created_at`, `updated_at` |
| `next_best_actions` | `created_at`, `updated_at` |
| `warmup_profiles` | `created_at`, `updated_at` |
| `campaign_warmup_state` | `created_at`, `updated_at` |
| `workflow_run_events` | `created_at` |
| `org_integrations` | `created_at`, `updated_at` |
| `qa_ingest_tokens` | `created_at`, `created_by` |
| `api_org_rate_limits` | `created_at`, `updated_at` |
| `cron_job_esperado` | `criado_em` |
| `oauth_state_nonces` | `created_at` |
| `org_credit_budgets` | `created_at`, `updated_at`, `updated_by` |
| `account_deletion_requests` | `created_at`, `updated_at` |
| `org_function_rate_limits` | `created_at`, `updated_at` |
| `client_error_reports` | `created_at` |
| `company_score_history` | `created_at` |
| `company_lifecycle_history` | `created_at` |
| `campaign_meetings` | `created_at` |
| `mirror_origins` | `created_at`, `updated_at` |
| `mirror_suppliers` | `created_at`, `updated_at` |
| `mirror_carriers` | `created_at`, `updated_at` |
| `mirror_contacts` | `created_at`, `updated_at` |
| `mirror_employees` | `created_at`, `updated_at` |
| `lead_score_models` | `criado_por` |
| `enrichment_provider_pricing` | `created_at`, `updated_at` |
| `enrichment_provider_runs` | `created_at` |
| `push_subscriptions` | `created_at` |
| `teams` | `created_at`, `created_by` |
| `message_channels` | `created_at`, `created_by`, `updated_at` |
| `message_logs` | `created_at` |
| `bi_embed_tokens` | `created_at`, `created_by`, `updated_at` |
| `audit_log_streams` | `created_at`, `created_by`, `updated_at` |
| `audit_log_stream_deliveries` | `created_at` |
| `consent_records` | `created_at`, `created_by` |
| `deal_task_calendar_links` | `created_at`, `updated_at` |
| `public_api_event_stream` | `created_at` |
| `login_attempts` | `created_at` |
| `plans` | `created_at`, `updated_at` |
| `organizations_deleted_audit` | `created_at`, `deleted_by` |
| `cron_http_pedidos` | `created_at` |
| `indicadores_360_chaves` | `criado_em` |
| `consentimento_atual` | `created_by` |
| `sales_goals_detailed` | `created_at`, `updated_at` |

## Dados pessoais / sensíveis (LGPD — cuidado em logs, exports, prompts de IA)

| Tabela | Coluna |
|---|---|
| `companies` | `phone` |
| `companies` | `email` |
| `companies` | `cnpj` |
| `companies` | `latitude` |
| `companies` | `longitude` |
| `stakeholders` | `email` |
| `stakeholders` | `phone` |
| `organization_invites` | `email` |
| `campaign_recipients` | `email` |
| `campaign_events` | `ip_address` |
| `email_accounts` | `email` |
| `api_request_logs` | `ip_address` |
| `email_suppressions` | `email` |
| `lusha_contacts` | `email` |
| `cnpj_enrich_cache` | `cnpj` |
| `cnpj_enrich_queue` | `cnpj` |
| `mirror_suppliers` | `cnpj` |
| `mirror_suppliers` | `email` |
| `mirror_suppliers` | `phone` |
| `mirror_carriers` | `cnpj` |
| `mirror_carriers` | `email` |
| `mirror_carriers` | `phone` |
| `mirror_contacts` | `email` |
| `mirror_contacts` | `phone` |
| `mirror_employees` | `email` |
| `login_attempts` | `email` |

## Colunas de dinheiro (tipo importa: numeric ✅ / float ❌)

| Tabela | Coluna | Tipo |
|---|---|---|
| `companies` | `price_range` | `string` |
| `webhooks` | `total_sent` | `integer` |
| `webhooks` | `total_failed` | `integer` |
| `partition_advisories` | `total_bytes` | `bigint` |
| `dlq_health_snapshots` | `total_items` | `BIGINT` |
| `lusha_search_sessions` | `total_found` | `INTEGER` |
| `lusha_search_sessions` | `total_empty` | `INTEGER` |
| `lusha_search_sessions` | `total_errors` | `INTEGER` |
| `lusha_search_sessions` | `total_duplicates` | `INTEGER` |
| `lusha_search_sessions` | `total_enriched` | `INTEGER` |
| `lusha_search_sessions` | `total_inserted_bitrix` | `INTEGER` |
| `pg_net_health_snapshots` | `total_requests` | `BIGINT` |
| `bulk_imports` | `total_rows` | `integer` |
| `enrichment_provider_runs` | `cost_estimated` | `numeric(12,` |
| `enrichment_provider_runs` | `cost_actual` | `numeric(12,` |
| `organizations_deleted_audit` | `total_audit_logs` | `integer` |
| `deal_lost_reason_stats` | `total_value` | `number` |
| `v_lusha_cache_stats` | `total_contacts` | `number` |
| `v_lux_enrichment_health` | `total_api_calls` | `number` |
| `v_lux_enrichment_health` | `total_contacts` | `number` |
