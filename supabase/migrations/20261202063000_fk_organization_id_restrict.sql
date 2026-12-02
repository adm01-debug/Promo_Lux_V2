-- =========================================================================
-- ETAPA 132 (G20-3) -- 1 de 2: chave estrangeira de organizacao, RESTRICT.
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
-- Criterio do `ON DELETE`, como a etapa pede: dado do cliente que nao pode desaparecer por acidente fica RESTRICT -- remover a organizacao passa a exigir que o dono trate esses registros antes, em vez de apaga-los em massa. Sao as 13 tabelas de cadastro, configuracao e trilha: companies, deals, campaigns, workflows, stakeholders, api_keys, webhooks, email_accounts, audit_logs, ipc_config, deal_stages, feature_flags, lusha_contacts.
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
     WHERE conrelid = 'public.companies'::regclass
       AND conname  = 'companies_organization_id_fkey'
  ) THEN
    ALTER TABLE public.companies
      ADD CONSTRAINT companies_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.deals'::regclass
       AND conname  = 'deals_organization_id_fkey'
  ) THEN
    ALTER TABLE public.deals
      ADD CONSTRAINT deals_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.campaigns'::regclass
       AND conname  = 'campaigns_organization_id_fkey'
  ) THEN
    ALTER TABLE public.campaigns
      ADD CONSTRAINT campaigns_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.workflows'::regclass
       AND conname  = 'workflows_organization_id_fkey'
  ) THEN
    ALTER TABLE public.workflows
      ADD CONSTRAINT workflows_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.stakeholders'::regclass
       AND conname  = 'stakeholders_organization_id_fkey'
  ) THEN
    ALTER TABLE public.stakeholders
      ADD CONSTRAINT stakeholders_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.api_keys'::regclass
       AND conname  = 'api_keys_organization_id_fkey'
  ) THEN
    ALTER TABLE public.api_keys
      ADD CONSTRAINT api_keys_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.webhooks'::regclass
       AND conname  = 'webhooks_organization_id_fkey'
  ) THEN
    ALTER TABLE public.webhooks
      ADD CONSTRAINT webhooks_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.email_accounts'::regclass
       AND conname  = 'email_accounts_organization_id_fkey'
  ) THEN
    ALTER TABLE public.email_accounts
      ADD CONSTRAINT email_accounts_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.audit_logs'::regclass
       AND conname  = 'audit_logs_organization_id_fkey'
  ) THEN
    ALTER TABLE public.audit_logs
      ADD CONSTRAINT audit_logs_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.ipc_config'::regclass
       AND conname  = 'ipc_config_organization_id_fkey'
  ) THEN
    ALTER TABLE public.ipc_config
      ADD CONSTRAINT ipc_config_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.deal_stages'::regclass
       AND conname  = 'deal_stages_organization_id_fkey'
  ) THEN
    ALTER TABLE public.deal_stages
      ADD CONSTRAINT deal_stages_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.feature_flags'::regclass
       AND conname  = 'feature_flags_organization_id_fkey'
  ) THEN
    ALTER TABLE public.feature_flags
      ADD CONSTRAINT feature_flags_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.lusha_contacts'::regclass
       AND conname  = 'lusha_contacts_organization_id_fkey'
  ) THEN
    ALTER TABLE public.lusha_contacts
      ADD CONSTRAINT lusha_contacts_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
      ON DELETE RESTRICT
      NOT VALID;
  END IF;
END $$;
