-- =============================================================================
-- CI Guard: Integridade dos gatilhos de auditoria
-- =============================================================================
-- Este script FALHA (RAISE EXCEPTION → psql exit code != 0) quando a topologia
-- de gatilhos de auditoria diverge do esperado. É a rede de segurança que
-- impede a regressão corrigida em `drop_broken_duplicate_audit_triggers`:
-- gatilhos duplicados/quebrados que gravavam em colunas inexistentes e usavam
-- valores fora do enum `audit_action`, o que faria QUALQUER insert/update/delete
-- das tabelas afetadas falhar em produção.
--
-- Postura esperada (fonte da verdade — manter em sincronia com as migrações):
--
--   • A função obsoleta `process_audit_log` NÃO deve existir.
--   • Toda tabela auditável deve ter EXATAMENTE 1 gatilho de auditoria, e ele
--     deve usar a função canônica `public.log_audit_event`.
--   • Nenhuma tabela pode ter mais de um gatilho de auditoria (duplicidade).
--
-- Qualquer desvio aborta o build.
-- =============================================================================

DO $$
DECLARE
  -- Tabelas que DEVEM ter exatamente um gatilho de auditoria canônico.
  -- Lista espelhada em supabase/migrations/20261216030000_auditoria_tabelas_negocio_r16.sql.
  -- Divergencia entre os dois arquivos falha o teste auditoriaCobertura.test.ts.
  expected_tables text[] := ARRAY[
    'account_deletion_requests',
    'api_keys',
    'audit_log_streams',
    'automation_steps',
    'bulk_imports',
    'campaign_meetings',
    'campaign_messages',
    'campaign_recipients',
    'campaign_replies',
    'campaign_warmup_state',
    'campaigns',
    'changelog_entries',
    'companies',
    'company_reviews',
    'dashboard_layouts',
    'data_subject_requests',
    'deal_lost_reasons',
    'deal_stages',
    'deal_tasks',
    'deals',
    'email_accounts',
    'email_suppressions',
    'email_templates',
    'feature_flags',
    'incidents',
    'intent_signals',
    'ip_allowlist',
    'ipc_config',
    'job_exports',
    'lead_score_models',
    'lusha_contacts',
    'message_channels',
    'mirror_carriers',
    'mirror_contacts',
    'mirror_employees',
    'mirror_suppliers',
    'org_credit_budgets',
    'org_integrations',
    'org_proxies',
    'org_violation_alerts',
    'organization_invites',
    'organization_members',
    'organizations',
    'partition_policies',
    'pii_redaction_rules',
    'profiles',
    'push_subscriptions',
    'qa_ingest_tokens',
    'reaper_alert_settings',
    'role_permissions',
    'sales_goals',
    'satisfaction_responses',
    'satisfaction_surveys',
    'scheduled_reports',
    'scrape_jobs',
    'sla_alert_settings',
    'stakeholders',
    'teams',
    'user_roles',
    'warmup_profiles',
    'webhooks',
    'workflow_runs',
    'workflows'
  ];
  v_tbl        text;
  v_count      integer;
  v_bad        text;
  v_errors     text := '';
BEGIN
  -- 1) A função obsoleta não pode ressurgir.
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'process_audit_log'
  ) THEN
    v_errors := v_errors || E'\n  • A função obsoleta public.process_audit_log() voltou a existir — remova-a.';
  END IF;

  -- 2) Cada tabela esperada precisa de exatamente 1 gatilho log_audit_event.
  FOREACH v_tbl IN ARRAY expected_tables LOOP
    SELECT count(*) INTO v_count
    FROM pg_trigger t
    JOIN pg_class c   ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p    ON p.oid = t.tgfoid
    WHERE NOT t.tgisinternal
      AND n.nspname = 'public'
      AND c.relname = v_tbl
      -- `auditar_contato_lusha` e a funcao canonica de lusha_contacts (PII de contato
      -- enriquecido), em producao desde antes de 20261125160000.
      AND p.proname IN ('log_audit_event', 'log_audit_event_safe', 'auditar_contato_lusha');

    IF v_count <> 1 THEN
      v_errors := v_errors || format(
        E'\n  • Tabela "%s": esperado 1 gatilho log_audit_event, encontrado %s.',
        v_tbl, v_count
      );
    END IF;
  END LOOP;

  -- 3) Nenhuma tabela pode ter mais de um gatilho de auditoria (qualquer função
  --    cujo nome contenha "audit"), o que indicaria duplicidade reintroduzida.
  FOR v_bad, v_count IN
    SELECT c.relname, count(*)
    FROM pg_trigger t
    JOIN pg_class c   ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p    ON p.oid = t.tgfoid
    WHERE NOT t.tgisinternal
      AND n.nspname = 'public'
      AND p.proname ILIKE '%audit%'
    GROUP BY c.relname
    HAVING count(*) > 1
  LOOP
    v_errors := v_errors || format(
      E'\n  • Tabela "%s" tem %s gatilhos de auditoria (duplicidade).',
      v_bad, v_count
    );
  END LOOP;

  IF length(v_errors) > 0 THEN
    RAISE EXCEPTION E'Integridade dos gatilhos de auditoria violada:%', v_errors;
  END IF;

  RAISE NOTICE 'OK: gatilhos de auditoria íntegros (1 log_audit_event por tabela, sem process_audit_log).';
END $$;
