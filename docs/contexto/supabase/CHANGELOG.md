# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-06 00:53 UTC

- **colunas** alterado (2): `public.client_error_reports.origem`, `public.lusha_search_sessions.enrichment_rate`
- **constraints** alterado (1): `public.client_error_reports.client_error_reports_origem_check`
- **functions** adicionado (10): `public.atualiza_taxa_da_sessao_do_contato()`, `public.atualiza_taxa_da_sessao_lusha()`, `public.auditar_contato_lusha()`, `public.calcular_taxa_enriquecimento(p_sessao uuid)`, `public.enfileirar_evento_execucao(_organization_id uuid, _event text, _payload jsonb)`, `public.mascarar_contato_lusha(_valor text)`, `public.my_deletion_dsar_status()`, `public.read_client_error_summary(_org_id uuid, _horas integer, _limite integer)`, `public.trg_scrape_job_webhook()`, `public.trg_workflow_run_webhook()`
- **functions** alterado (3): `public.enqueue_webhook_event()`, `public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role)`, `public.has_permission(_org_id uuid, _user_id uuid, _resource text, _action text)`
- **lints** adicionado (1): `policy_auth_fn_not_wrapped:public.audit_logs.Admins view audit logs`
- **migrations** adicionado (7): `20261205170000_leitor_erros_cliente`, `20261205171000_titular_ve_andamento_dsar`, `20261205180000_webhook_eventos_de_scrape_e_workflow`, `20261205182000_auditoria_de_contatos_lusha`, `20261205190000_policies_usam_a_matriz_de_permissoes`, `20261205200000_taxa_de_enriquecimento_preenchida`, `20261205210000_origem_query_no_coletor`
- **policies (RLS)** adicionado (1): `public.audit_logs.Admins view audit logs`
- **policies (RLS)** alterado (2): `public.api_request_logs.Admins view org api_request_logs`, `public.audit_logs.Admins view org audit logs`
- **triggers** adicionado (5): `public.lusha_contacts.trg_audit_lusha_contacts`, `public.lusha_contacts.trg_lc_calcula_taxa`, `public.lusha_search_sessions.trg_lss_calcula_taxa`, `public.scrape_jobs.trg_wh_scrape_jobs`, `public.workflow_runs.trg_wh_workflow_runs`

## 2026-12-05 14:29 UTC

- Snapshot inicial.


## 2026-12-05 02:07 UTC

- **colunas** adicionado (1): `public.organization_members.last_known_ip`
- **functions** adicionado (3): `public.current_request_ip()`, `public.get_my_ip_access()`, `public.ip_blocked_org(_user_id uuid)`
- **functions** alterado (68): `public._dsar_pseudonymize(_tbl text, _org_id uuid, _email text, _token text, _masked_email text, _cols jsonb)`, `public._pii_redact_jsonb(_org_id uuid, _data jsonb, _depth integer)`, `public.archive_cron_http_results()`, `public.audit_log_facets(_org_id uuid)`, `public.cancel_account_deletion()`, `public.count_audit_logs(_org_id uuid, _from timestamp with time zone, _to timestamp with time zone, _action text, _table_name text, _actor_id uuid)`, `public.create_dsar_request(_org_id uuid, _request_type text, _subject_email text, _subject_name text, _subject_user_id uuid, _legal_basis text, _notes text)`, `public.dismiss_next_best_action(_id uuid)`, `public.dismiss_retry_advisory(_advisory_id uuid)`, `public.dsar_sla_alerts(_org_id uuid, _within_days integer)`, `public.dsar_token(_value text)`, `public.duplicate_email_template(_template_id uuid, _name text)`, `public.enforce_incident_public_admin()`, `public.enforce_soft_delete_admin_only()`, `public.erase_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid, _reason text)`, `public.export_audit_logs(_org_id uuid, _from timestamp with time zone, _to timestamp with time zone, _action text, _table_name text, _actor_id uuid, _after_created_at timestamp with time zone, _after_id uuid, _limit integer)`, `public.export_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid)`, `public.fulfill_dsar_request(_org_id uuid, _request_id uuid, _notes text)`, `public.get_my_ip_status()`, `public.get_public_status()`, `public.get_public_uptime(_days integer)`, `public.get_sector_summary(p_user_id uuid)`, `public.get_survey_by_token(_token text)`, `public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role)`, `public.has_role(_user_id uuid, _role app_role)`, `public.herda_soft_delete_da_empresa()`, `public.ipc_config_unico_ativo()`, `public.is_ip_allowed(_org_id uuid, _ip text)`, `public.is_org_member(_org_id uuid, _user_id uuid)`, `public.list_dsar_requests(_org_id uuid)`, `public.list_my_sessions()`, `public.list_next_best_actions(_org_id uuid, _limit integer, _include_dismissed boolean)`, `public.list_pii_rules(_org_id uuid)`, `public.lixeira_excluir_definitivo(_org_id uuid, _tabela text, _id uuid)`, `public.lixeira_exige_admin(_org_id uuid, _tabela text)`, `public.lixeira_listar(_org_id uuid, _tabela text, _coluna_rotulo text, _limite integer)`, `public.lixeira_restaurar(_org_id uuid, _tabela text, _id uuid)`, `public.lixeira_tabela_permitida(_tabela text)`, `public.log_audit_event_safe()`, `public.mark_email_template_used(_template_id uuid)` … (+28)
- **lints** adicionado (4): `rpc_anon_executable:public.get_public_status()`, `rpc_anon_executable:public.get_public_uptime(_days integer)`, `rpc_anon_executable:public.get_survey_by_token(_token text)`, `rpc_anon_executable:public.submit_survey_response(_token text, _score integer, _comment text)`
- **migrations** adicionado (4): `20261204190000_enforce_ip_allowlist`, `20261204200000_ip_acesso_status`, `20261204203000_ip_por_usuario`, `20261204220000_anon_apenas_rpcs_publicas`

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

