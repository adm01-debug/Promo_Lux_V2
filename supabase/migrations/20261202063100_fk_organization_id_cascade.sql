-- =========================================================================
-- ETAPA 132 (G20-3) -- 2 de 2: chave estrangeira de organizacao, CASCADE.
--
-- Levantamento feito sobre as 305 migrations aplicadas num Postgres 16 limpo
-- (replay completo nesta sessao, nao leitura de texto): 83 tabelas de
-- `public` tem `organization_id` e **35 nao declaram** a chave estrangeira
-- para `public.organizations`. A auditoria contou "15 de 65" em 22/11; o
-- numero cresceu com as tabelas novas -- divergencia registrada na PR.
-- Consulta usada:
--   SELECT c.table_name FROM information_schema.columns c
--    WHERE c.table_schema='public' AND c.column_name='organization_id'
--      AND NOT EXISTS (SELECT 1 FROM pg_constraint con
--            JOIN pg_attribute a ON a.attrelid=con.conrelid AND a.attnum=ANY(con.conkey)
--           WHERE con.contype='f' AND con.confrelid='public.organizations'::regclass
--             AND con.conrelid=('public.'||c.table_name)::regclass
--             AND a.attname='organization_id');
--
-- Criterio do `ON DELETE`, como a etapa pede: dado derivado -- fila, log, evento, cache de execucao e item que so faz sentido com a organizacao viva -- fica CASCADE, senao a remocao da organizacao travaria nas 22 tabelas: agent_chat_messages, api_request_logs, campaign_events, campaign_messages, campaign_recipients, campaign_replies, deal_activities, deal_tasks, email_sync_log, intent_signals, lusha_credit_usage_log, lusha_dm_search_history, lusha_search_sessions, notifications, oauth_sandbox_snapshots, oracle_rate_limits, scrape_dead_letter, scrape_jobs, scrape_queue, scrape_results, webhook_deliveries, workflow_runs.
--
-- **NOT VALID de proposito.** Nao ha acesso SQL ao banco oficial
-- (`pttzwlbidamibjssqiqb`) nesta sessao: e NAO VERIFICADO se existe linha
-- orfa (`organization_id` que nao existe em `organizations`). Com NOT VALID a
-- chave e cobrada em toda escrita nova -- inserir com organizacao inexistente
-- passa a ser recusado pelo banco, que e a verificacao da etapa -- sem
-- derrubar o deploy por causa de linha antiga. Depois de medir e limpar os
-- orfaos, o dono valida o historico com:
--   ALTER TABLE public.<tabela> VALIDATE CONSTRAINT <tabela>_organization_id_fkey;
-- Levantamento de orfaos (leitura):
--   SELECT count(*) FROM public.<tabela> t
--    WHERE t.organization_id IS NOT NULL
--      AND NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = t.organization_id);
--
-- Idempotente: cada bloco so cria se a constraint ainda nao existir.
-- Reverter: ALTER TABLE public.<tabela> DROP CONSTRAINT <tabela>_organization_id_fkey;
-- =========================================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.agent_chat_messages'::regclass
       AND conname  = 'agent_chat_messages_organization_id_fkey'
  ) THEN
    ALTER TABLE public.agent_chat_messages
      ADD CONSTRAINT agent_chat_messages_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.api_request_logs'::regclass
       AND conname  = 'api_request_logs_organization_id_fkey'
  ) THEN
    ALTER TABLE public.api_request_logs
      ADD CONSTRAINT api_request_logs_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.campaign_events'::regclass
       AND conname  = 'campaign_events_organization_id_fkey'
  ) THEN
    ALTER TABLE public.campaign_events
      ADD CONSTRAINT campaign_events_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.campaign_messages'::regclass
       AND conname  = 'campaign_messages_organization_id_fkey'
  ) THEN
    ALTER TABLE public.campaign_messages
      ADD CONSTRAINT campaign_messages_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.campaign_recipients'::regclass
       AND conname  = 'campaign_recipients_organization_id_fkey'
  ) THEN
    ALTER TABLE public.campaign_recipients
      ADD CONSTRAINT campaign_recipients_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.campaign_replies'::regclass
       AND conname  = 'campaign_replies_organization_id_fkey'
  ) THEN
    ALTER TABLE public.campaign_replies
      ADD CONSTRAINT campaign_replies_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.deal_activities'::regclass
       AND conname  = 'deal_activities_organization_id_fkey'
  ) THEN
    ALTER TABLE public.deal_activities
      ADD CONSTRAINT deal_activities_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.deal_tasks'::regclass
       AND conname  = 'deal_tasks_organization_id_fkey'
  ) THEN
    ALTER TABLE public.deal_tasks
      ADD CONSTRAINT deal_tasks_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.email_sync_log'::regclass
       AND conname  = 'email_sync_log_organization_id_fkey'
  ) THEN
    ALTER TABLE public.email_sync_log
      ADD CONSTRAINT email_sync_log_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.intent_signals'::regclass
       AND conname  = 'intent_signals_organization_id_fkey'
  ) THEN
    ALTER TABLE public.intent_signals
      ADD CONSTRAINT intent_signals_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.lusha_credit_usage_log'::regclass
       AND conname  = 'lusha_credit_usage_log_organization_id_fkey'
  ) THEN
    ALTER TABLE public.lusha_credit_usage_log
      ADD CONSTRAINT lusha_credit_usage_log_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.lusha_dm_search_history'::regclass
       AND conname  = 'lusha_dm_search_history_organization_id_fkey'
  ) THEN
    ALTER TABLE public.lusha_dm_search_history
      ADD CONSTRAINT lusha_dm_search_history_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.lusha_search_sessions'::regclass
       AND conname  = 'lusha_search_sessions_organization_id_fkey'
  ) THEN
    ALTER TABLE public.lusha_search_sessions
      ADD CONSTRAINT lusha_search_sessions_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.notifications'::regclass
       AND conname  = 'notifications_organization_id_fkey'
  ) THEN
    ALTER TABLE public.notifications
      ADD CONSTRAINT notifications_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.oauth_sandbox_snapshots'::regclass
       AND conname  = 'oauth_sandbox_snapshots_organization_id_fkey'
  ) THEN
    ALTER TABLE public.oauth_sandbox_snapshots
      ADD CONSTRAINT oauth_sandbox_snapshots_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.oracle_rate_limits'::regclass
       AND conname  = 'oracle_rate_limits_organization_id_fkey'
  ) THEN
    ALTER TABLE public.oracle_rate_limits
      ADD CONSTRAINT oracle_rate_limits_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.scrape_dead_letter'::regclass
       AND conname  = 'scrape_dead_letter_organization_id_fkey'
  ) THEN
    ALTER TABLE public.scrape_dead_letter
      ADD CONSTRAINT scrape_dead_letter_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.scrape_jobs'::regclass
       AND conname  = 'scrape_jobs_organization_id_fkey'
  ) THEN
    ALTER TABLE public.scrape_jobs
      ADD CONSTRAINT scrape_jobs_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.scrape_queue'::regclass
       AND conname  = 'scrape_queue_organization_id_fkey'
  ) THEN
    ALTER TABLE public.scrape_queue
      ADD CONSTRAINT scrape_queue_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.scrape_results'::regclass
       AND conname  = 'scrape_results_organization_id_fkey'
  ) THEN
    ALTER TABLE public.scrape_results
      ADD CONSTRAINT scrape_results_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.webhook_deliveries'::regclass
       AND conname  = 'webhook_deliveries_organization_id_fkey'
  ) THEN
    ALTER TABLE public.webhook_deliveries
      ADD CONSTRAINT webhook_deliveries_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.workflow_runs'::regclass
       AND conname  = 'workflow_runs_organization_id_fkey'
  ) THEN
    ALTER TABLE public.workflow_runs
      ADD CONSTRAINT workflow_runs_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;
