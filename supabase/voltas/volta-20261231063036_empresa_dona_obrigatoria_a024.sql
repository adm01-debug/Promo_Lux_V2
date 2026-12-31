-- Volta da migration 20261231063036_empresa_dona_obrigatoria_a024.sql (E022 / A-024).
-- Regra do coordenador: desfazer fica em supabase/voltas, com o MESMO numero,
-- e sempre com BEGIN/COMMIT para nao meio-aplicar.
-- Rodar com: psql -v ON_ERROR_STOP=1 --single-transaction -f <este arquivo>
--
-- ATENCAO: esta volta NAO apaga nenhuma linha. Ela so permite que a coluna
-- volte a aceitar nulo. Se existir linha gravada sem empresa depois da ida,
-- ela continua la e sera recusada na proxima ida.

BEGIN;

ALTER TABLE public.automation_alerts       ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE public.bulk_imports            ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE public.dashboard_layouts       ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE public.deal_predictions        ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE public.job_exports             ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE public.lead_scores             ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE public.lusha_dm_search_history ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE public.retry_policy_advisories ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE public.scheduled_reports       ALTER COLUMN organization_id DROP NOT NULL;

ALTER TABLE public.audit_logs         ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE public.api_request_logs   ALTER COLUMN organization_id DROP NOT NULL;

COMMIT;
