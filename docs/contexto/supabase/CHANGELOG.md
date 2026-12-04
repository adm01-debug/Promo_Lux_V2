# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-04 19:44 UTC

- **functions** alterado (30): `public.circuit_breaker_settings_touch()`, `public.enforce_incident_public_admin()`, `public.enforce_soft_delete_admin_only()`, `public.handle_new_organization()`, `public.handle_new_user()`, `public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role)`, `public.herda_soft_delete_da_empresa()`, `public.increment_version()`, `public.ipc_config_unico_ativo()`, `public.log_audit_event()`, `public.log_audit_event_safe()`, `public.log_deal_stage_change()`, `public.log_queue_sla_change()`, `public.normalize_suppression_email()`, `public.notify_on_enrichment()`, `public.notify_on_workflow_complete()`, `public.prevent_user_id_change()`, `public.propaga_soft_delete_stakeholders()`, `public.require_lost_reason_on_loss()`, `public.scrape_jobs_set_config_hash()`, `public.set_deal_closed_at()`, `public.set_deal_closed_at_insert()`, `public.sync_suppression_from_recipient()`, `public.update_automation_steps_updated_at()`, `public.update_updated_at_column()`, `public.validate_api_latency_alert_settings()`, `public.validate_company_rating()`, `public.validate_deal_stage_transition()`, `public.validate_dlq_alert_settings()`, `public.validate_ipc_score()`
- **indexes** adicionado (2): `public.idx_campaign_recipients_campaign_stakeholder`, `public.idx_campaign_recipients_email`
- **indexes** removido (1): `public.idx_campaign_recipients_unique`
- **migrations** adicionado (2): `20261204150000_destinatarios_unicos_por_contato`, `20261204180000_revoke_anon_gatilhos`

## 2026-12-04 11:06 UTC

- **functions** alterado (2): `public.check_auth_rate_limit(p_identifier text, p_max_attempts integer, p_window_minutes integer)`, `public.check_auth_rate_limit_distinct_ips(p_identifier text, p_caller_ip text, p_max_identifiers integer)`
- **migrations** adicionado (3): `20261203200000_rate_limit_login_por_ip`, `20261203200100_monitoramento_erro_navegador`, `20261203210000_anon_sem_escrita_em_public`
- **policies (RLS)** adicionado (1): `public.auth_rate_limits.Servico interno apenas`
- **policies (RLS)** removido (2): `public.auth_rate_limits.Serviço interno apenas`, `public.auth_rate_limits.System can manage auth rate limits`

## 2026-12-03 22:06 UTC

- Snapshot inicial.

