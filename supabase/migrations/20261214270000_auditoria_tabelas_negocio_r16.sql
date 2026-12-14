-- R1.6 — Auditoria nas tabelas de negocio, identidade e seguranca.
--
-- Medido em producao em 14/12/2026: 145 tabelas em `public`, 125 com `id` uuid e
-- apenas 20 com gatilho de auditoria. As 105 restantes com `id` uuid ficavam sem
-- trilha, entre elas profiles (PII de todos os usuarios), organization_invites,
-- message_channels e org_integrations (credenciais de envio e integracao),
-- data_subject_requests (LGPD), job_exports, email_suppressions e webhooks.
--
-- Politica aplicada aqui (cobertura parcial, decidida item por item sobre a
-- medicao acima):
--   AUDITA dado de negocio, identidade/PII, configuracao de seguranca,
--   credencial e movimento de dados (importacao/exportacao).
--   FICA FORA telemetria e serie temporal (*_snapshots, *_history, *_alert_history,
--   api_request_logs, *_health_snapshots), fila/retry/dead letter, chave de
--   idempotencia, tabelas de rate limit, logs derivados e `deal_activities`
--   (que ja e a propria trilha de atividade comercial).
--   Tambem ficam fora, por impossibilidade estrutural, as 20 tabelas de `public`
--   sem coluna `id` uuid: `audit_logs.record_id` e uuid NOT NULL.
--
-- Usa `log_audit_event_safe()` (20261125160000): resolve id/organization_id/user_id
-- via to_jsonb (tabela sem a coluna nao derruba a escrita) e remove campos de
-- segredo do payload (token, secret, key_hash, password).
--
-- Tabela criada depois deste ponto: chame public.anexar_auditoria('<tabela>') na
-- propria migration que a cria. A funcao e idempotente e valida o `id` uuid.

create or replace function public.anexar_auditoria(p_tabela text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_rel regclass := to_regclass(format('public.%I', p_tabela));
begin
  if v_rel is null then
    raise exception 'anexar_auditoria: tabela public.% nao existe', p_tabela;
  end if;

  if not exists (
    select 1 from pg_attribute a
    where a.attrelid = v_rel
      and a.attname = 'id'
      and a.atttypid = 'uuid'::regtype
      and not a.attisdropped
  ) then
    raise exception
      'anexar_auditoria: public.% nao tem coluna id uuid; audit_logs.record_id e uuid NOT NULL', p_tabela;
  end if;

  execute format('drop trigger if exists %I on public.%I', 'trg_audit_' || p_tabela, p_tabela);
  execute format(
    'create trigger %I after insert or update or delete on public.%I for each row execute function public.log_audit_event_safe()',
    'trg_audit_' || p_tabela, p_tabela
  );
end;
$$;

comment on function public.anexar_auditoria(text) is
  'Anexa o gatilho de auditoria canonico (log_audit_event_safe) a uma tabela public com id uuid. Idempotente; usado em 20261214270000 e pelas proximas migrations.';

-- DDL privilegiado: nao expor a anon/authenticated (Supabase concede EXECUTE a PUBLIC por padrao).
revoke all on function public.anexar_auditoria(text) from public, anon, authenticated;
grant execute on function public.anexar_auditoria(text) to service_role;

do $$
declare
  v_tabela text;

  -- Dado de negocio, identidade/PII, configuracao de seguranca, credencial e
  -- movimento de dados. `audit_log_streams` (SIEM, PR #662) entra quando aquela
  -- migration estiver na main — aqui a tabela ainda nao existe em replay. Ordem alfabetica = mesma lista de
  -- scripts/sql/check-audit-triggers.sql (o teste auditoriaCobertura.test.ts
  -- compara as duas listas byte a byte).
  v_tabelas constant text[] := array[
    'automation_steps',
    'bulk_imports',
    'campaign_meetings',
    'campaign_messages',
    'campaign_recipients',
    'campaign_replies',
    'campaign_warmup_state',
    'changelog_entries',
    'company_reviews',
    'dashboard_layouts',
    'data_subject_requests',
    'deal_stages',
    'deal_tasks',
    'email_suppressions',
    'email_templates',
    'feature_flags',
    'incidents',
    'intent_signals',
    'ipc_config',
    'job_exports',
    'lead_score_models',
    'message_channels',
    'mirror_carriers',
    'mirror_contacts',
    'mirror_employees',
    'mirror_suppliers',
    'org_integrations',
    'org_proxies',
    'org_violation_alerts',
    'organization_invites',
    'partition_policies',
    'pii_redaction_rules',
    'profiles',
    'push_subscriptions',
    'qa_ingest_tokens',
    'reaper_alert_settings',
    'sales_goals',
    'satisfaction_responses',
    'satisfaction_surveys',
    'sla_alert_settings',
    'teams',
    'warmup_profiles',
    'webhooks'
  ];
begin
  foreach v_tabela in array v_tabelas loop
    perform public.anexar_auditoria(v_tabela);
  end loop;

  raise notice 'R1.6: % tabelas passaram a ter gatilho de auditoria', array_length(v_tabelas, 1);
end $$;
