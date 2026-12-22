# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-22 21:10 UTC

- **migrations** adicionado (1): `20261216040000_avatar_perfil_f25`
- **migrations** removido (1): `20261214290000_avatar_perfil_f25`

## 2026-12-22 18:01 UTC

- **functions** alterado (41): `public._dsar_pseudonymize(_tbl text, _org_id uuid, _email text, _token text, _masked_email text, _cols jsonb)`, `public.aal2_quando_mfa_obrigatorio()`, `public.accept_org_invite(_token text)`, `public.admin_mfa_policy()`, `public.advance_recipient_step(_recipient_id uuid, _next_step integer, _next_action_at timestamp with time zone, _completed boolean, _error text)`, `public.assert_service_or_admin()`, `public.capture_db_health_snapshot()`, `public.check_auth_rate_limit(p_identifier text, p_max_attempts integer, p_window_minutes integer)`, `public.check_auth_rate_limit_distinct_ips(p_identifier text, p_caller_ip text, p_max_identifiers integer)`, `public.check_oracle_rate_limit(_organization_id uuid, _action text, _limit integer)`, `public.compute_deal_prediction(_deal_id uuid)`, `public.compute_lead_score(_stakeholder_id uuid)`, `public.compute_sla_backoff(p_sla_seconds integer, p_attempt integer)`, `public.count_recent_org_violations(_window_minutes integer)`, `public.create_default_deal_stages(_user_id uuid)`, `public.create_dsar_request(_org_id uuid, _request_type text, _subject_email text, _subject_name text, _subject_user_id uuid, _legal_basis text, _notes text)`, `public.create_dsar_request(_org_id uuid, _request_type text, _subject_email text, _subject_name text, _subject_user_id uuid, _legal_basis text, _notes text, _subject_handles text[], _subject_urls text[])`, `public.current_request_ip()`, `public.default_org_for_current_user()`, `public.default_role_permissions()`, `public.dsar_token(_value text)`, `public.enforce_soft_delete_admin_only()`, `public.erase_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid, _reason text, _subject_handles text[], _subject_urls text[])`, `public.fn_web_scrape_regression_check(_threshold numeric)`, `public.get_sector_summary(p_user_id uuid)`, `public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role)`, `public.has_permission(_org_id uuid, _user_id uuid, _resource text, _action text)`, `public.has_role(_user_id uuid, _role app_role)`, `public.is_ip_allowed(_org_id uuid, _ip text)`, `public.is_org_member(_org_id uuid, _user_id uuid)`, `public.log_audit_event_safe()`, `public.normal_two_sided_p(_z double precision)`, `public.notify_on_enrichment()`, `public.prevent_user_id_change()`, `public.prune_audit_logs(retention_days integer)`, `public.reap_stuck_queue_tasks(p_stale_after_seconds integer)`, `public.require_lost_reason_on_loss()`, `public.set_require_admin_mfa_flag(_enabled boolean)`, `public.touch_api_key(_key_id uuid)`, `public.update_updated_at_column()` … (+1)

## 2026-12-21 22:09 UTC

- **migrations** adicionado (1): `20261214290000_avatar_perfil_f25`
- **storage buckets** adicionado (1): `avatars`

## 2026-12-18 21:31 UTC

- Snapshot inicial.

