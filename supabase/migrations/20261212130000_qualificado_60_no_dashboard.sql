-- Etapa 099 (segunda metade): `get_dashboard_stats` contava lead qualificado com
-- `ipc_score >= 75`, enquanto o front usa `QUALIFIED_SCORE_THRESHOLD = 60`
-- (`src/components/lux/company-filters-utils.ts`). O card do dashboard mostrava
-- menos qualificados do que a lista de empresas para o mesmo conjunto de dados.
-- O limiar passa a ser 60 nos dois lados; nada mais muda na funcao.
CREATE OR REPLACE FUNCTION public.get_dashboard_stats(p_org_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    result JSONB;
    -- Etapa 141: dia no fuso do negocio, nao no fuso do servidor.
    v_today timestamptz := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.organization_members
        WHERE organization_id = p_org_id AND user_id = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Acesso negado a organizacao';
    END IF;

    SELECT jsonb_build_object(
        'activeWorkflows', (SELECT count(*) FROM public.workflows WHERE organization_id = p_org_id AND status IN ('active', 'running') AND deleted_at IS NULL),
        'runningWorkflows', (SELECT count(*) FROM public.workflows WHERE organization_id = p_org_id AND status = 'running' AND deleted_at IS NULL),
        'totalCompanies', (SELECT count(*) FROM public.companies WHERE organization_id = p_org_id AND deleted_at IS NULL),
        'enrichedCompanies', (SELECT count(*) FROM public.companies WHERE organization_id = p_org_id AND enriched = true AND deleted_at IS NULL),
        'qualifiedCompanies', (SELECT count(*) FROM public.companies WHERE organization_id = p_org_id AND ipc_score >= 60 AND deleted_at IS NULL),
        'avgIpcScore', (SELECT COALESCE(ROUND(AVG(ipc_score)), 0) FROM public.companies WHERE organization_id = p_org_id AND ipc_score IS NOT NULL AND deleted_at IS NULL),
        'todayScrapeJobs', (SELECT count(*) FROM public.scrape_jobs WHERE organization_id = p_org_id AND created_at >= v_today),
        'totalScrapeJobs', (SELECT count(*) FROM public.scrape_jobs WHERE organization_id = p_org_id),
        'completedScrapeJobs', (SELECT count(*) FROM public.scrape_jobs WHERE organization_id = p_org_id AND status = 'completed'),
        'totalDeals', (SELECT count(*) FROM public.deals WHERE organization_id = p_org_id AND deleted_at IS NULL),
        'dealsValue', (SELECT COALESCE(SUM(value), 0) FROM public.deals WHERE organization_id = p_org_id AND deleted_at IS NULL),
        'totalApiKeys', (SELECT count(*) FROM public.api_keys WHERE organization_id = p_org_id AND deleted_at IS NULL),
        'totalWebhooks', (SELECT count(*) FROM public.webhooks WHERE organization_id = p_org_id AND deleted_at IS NULL)
    ) INTO result;

    RETURN result;
END;
$function$;
