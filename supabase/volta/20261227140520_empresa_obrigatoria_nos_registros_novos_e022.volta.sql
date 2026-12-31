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
-- a E022 tambem pos a mesma trava em duas tabelas que continuam aceitando nulo
-- (nelas o nulo e o aviso global): a volta tira a trava e mantem a coluna como estava.
ALTER TABLE IF EXISTS public.automation_alerts          DROP CONSTRAINT IF EXISTS automation_alerts_empresa_obrigatoria;
ALTER TABLE IF EXISTS public.lusha_dm_search_history    DROP CONSTRAINT IF EXISTS lusha_dm_search_history_empresa_obrigatoria;
DROP TRIGGER IF EXISTS automation_alerts_empresa_obrigatoria ON public.automation_alerts;
DROP TRIGGER IF EXISTS lusha_dm_search_history_empresa_obrigatoria ON public.lusha_dm_search_history;

COMMIT;
