-- Etapa 109 (achados G20-2, G29-2) -- LEVANTAMENTO CONCLUIDO: nao ha CHECK a criar.
--
-- O plano pedia CHECK em campaigns.status, workflows.status e scrape_jobs.status.
-- O levantamento do schema real mostra que as tres colunas JA sao tipos
-- enumerados desde 20261124070000_baseline_drift_schema_logico.sql:176-200:
--
--   campaigns.status   -> public.campaign_status   (draft, active, paused, completed, archived)
--   workflows.status   -> public.workflow_status   (draft, active, paused, completed, failed, running, ...)
--   scrape_jobs.status -> public.scrape_job_status (pending, running, working, ...)
--
-- Enum ja barra qualquer valor fora da lista na escrita: um CHECK adicional em
-- cima deles e redundante. Pior: um CHECK com o conjunto do FRONT
-- ('draft','active','paused','completed', que e o que src/components/lux/
-- CampaignsView.tsx:25 declara) REMOVERIA o valor 'archived', que o enum aceita
-- e que src/integrations/supabase/types.ts:7407 conhece -- uma escrita legitima
-- passaria a falhar com "violates check constraint". Era exatamente isso que a
-- primeira versao desta migration fazia.
--
-- Esta migration apenas garante o que importa e nao pode depender do historico:
-- que os tres tipos existam com o conjunto que a aplicacao conhece. Se algum dia
-- o tipo nao existir, ela cria; se existir, ADICIONA o valor que faltar (ADD
-- VALUE e seguro e idempotente aqui) e nunca remove nenhum.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'campaign_status' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.campaign_status AS ENUM ('draft', 'active', 'paused', 'completed', 'archived');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'workflow_status' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.workflow_status AS ENUM ('draft', 'active', 'paused', 'completed', 'failed', 'running');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'scrape_job_status' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.scrape_job_status AS ENUM ('pending', 'running', 'working', 'completed', 'failed', 'cancelled');
  END IF;
END $$;

-- Idempotente: so adiciona o que faltar. ADD VALUE nao pode rodar dentro de bloco
-- com uso imediato do valor, por isso cada um fica na sua instrucao.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
                 JOIN pg_namespace n ON n.oid = t.typnamespace
                 WHERE t.typname = 'campaign_status' AND n.nspname = 'public' AND e.enumlabel = 'archived') THEN
    ALTER TYPE public.campaign_status ADD VALUE 'archived';
  END IF;
END $$;

-- O CHECK errado da primeira versao desta PR pode ter sido aplicado em um banco de
-- preview: garante que ele nao fica para tras rejeitando 'archived'.
ALTER TABLE public.campaigns DROP CONSTRAINT IF EXISTS campaigns_status_check;

COMMENT ON COLUMN public.campaigns.status IS
  'Etapa 109: tipo campaign_status (draft, active, paused, completed, archived). O enum ja barra valor fora da lista -- nao existe CHECK adicional.';