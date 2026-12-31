-- Volta de 20261231070000_gravacao_sem_empresa_nao_falha_calada_a024.sql
-- Devolve o banco ao estado anterior: sem DEFAULT de organizacao nas 8 tabelas
-- e sem o gatilho que preenchia pela linha-pai.
-- Rodar SEMPRE com: psql -v ON_ERROR_STOP=1 --single-transaction

BEGIN;

DROP TRIGGER IF EXISTS trg_org_do_pai ON public.deal_predictions;
DROP TRIGGER IF EXISTS trg_org_do_pai ON public.lead_scores;
DROP TRIGGER IF EXISTS trg_org_do_pai ON public.job_exports;

DROP FUNCTION IF EXISTS public.lux_preenche_organizacao_da_linha_pai();

ALTER TABLE public.automation_alerts        ALTER COLUMN organization_id DROP DEFAULT;
ALTER TABLE public.bulk_imports             ALTER COLUMN organization_id DROP DEFAULT;
ALTER TABLE public.dashboard_layouts        ALTER COLUMN organization_id DROP DEFAULT;
ALTER TABLE public.deal_predictions         ALTER COLUMN organization_id DROP DEFAULT;
ALTER TABLE public.job_exports              ALTER COLUMN organization_id DROP DEFAULT;
ALTER TABLE public.lead_scores              ALTER COLUMN organization_id DROP DEFAULT;
ALTER TABLE public.lusha_dm_search_history  ALTER COLUMN organization_id DROP DEFAULT;
ALTER TABLE public.scheduled_reports        ALTER COLUMN organization_id DROP DEFAULT;

COMMENT ON COLUMN public.retry_policy_advisories.organization_id IS NULL;

COMMIT;
