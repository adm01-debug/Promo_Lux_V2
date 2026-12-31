-- Desfazer da E022 (20261227140520): as 5 colunas voltam a aceitar nulo e as travas de empresa
-- saem. As tabelas ja tinham organization_id antes da E022 (a E021 so preencheu); a E022 so trocou
-- a coluna para NOT NULL, entao o desfazer devolve o estado anterior. Nenhuma linha e apagada.
\set ON_ERROR_STOP on
BEGIN;
-- as 5 colunas da E022 voltam a aceitar nulo
ALTER TABLE IF EXISTS public.bulk_imports       ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.deal_predictions   ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.job_exports        ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.lead_scores        ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.scheduled_reports  ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.bulk_imports       DROP CONSTRAINT IF EXISTS bulk_imports_empresa_obrigatoria;
ALTER TABLE IF EXISTS public.deal_predictions   DROP CONSTRAINT IF EXISTS deal_predictions_empresa_obrigatoria;
ALTER TABLE IF EXISTS public.job_exports        DROP CONSTRAINT IF EXISTS job_exports_empresa_obrigatoria;
ALTER TABLE IF EXISTS public.lead_scores        DROP CONSTRAINT IF EXISTS lead_scores_empresa_obrigatoria;
ALTER TABLE IF EXISTS public.scheduled_reports  DROP CONSTRAINT IF EXISTS scheduled_reports_empresa_obrigatoria;

COMMIT;
