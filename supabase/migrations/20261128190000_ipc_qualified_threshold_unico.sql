-- Etapa 099 — limite único de "lead qualificado" no lado do banco.
--
-- Antes desta migration o numero estava escrito em dois lugares e divergia:
--   * 20260522142002 -> dashboard stats: ipc_score >= 75 ("qualifiedCompanies")
--   * 20260721225534 -> enrichment_funnel_counts: >= 60 ("high_score") e >= 75 ("qualified")
-- O front usa QUALIFIED_SCORE_THRESHOLD = 60 (src/components/lux/company-filters-utils.ts).
-- Esta migration alinha o banco ao front (60) e deixa o numero em UM lugar.

CREATE OR REPLACE FUNCTION public.ipc_qualified_threshold()
RETURNS integer
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT 60::integer;
$$;

COMMENT ON FUNCTION public.ipc_qualified_threshold() IS
  'Nota minima de "lead qualificado". Fonte unica no banco (etapa 099). Espelha QUALIFIED_SCORE_THRESHOLD do front.';

REVOKE ALL ON FUNCTION public.ipc_qualified_threshold() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ipc_qualified_threshold() TO authenticated, service_role;

-- enrichment_funnel_counts passa a ler o limiar da funcao.
CREATE OR REPLACE FUNCTION public.enrichment_funnel_counts()
RETURNS TABLE(total BIGINT, enriched BIGINT, high_score BIGINT, qualified BIGINT)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    COUNT(*)::BIGINT AS total,
    COUNT(*) FILTER (WHERE enriched = true)::BIGINT AS enriched,
    COUNT(*) FILTER (WHERE ipc_score >= 60)::BIGINT AS high_score,
    COUNT(*) FILTER (WHERE ipc_score >= public.ipc_qualified_threshold())::BIGINT AS qualified
  FROM public.companies
  WHERE deleted_at IS NULL;
$$;

REVOKE ALL ON FUNCTION public.enrichment_funnel_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enrichment_funnel_counts() TO authenticated, service_role;
-- get_dashboard_stats passa a usar o mesmo limiar (antes: >= 75).
CREATE OR REPLACE FUNCTION public.get_dashboard_stats(p_org_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    result JSONB;
    v_today TIMESTAMP WITH TIME ZONE := CURRENT_DATE;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.organization_members
        WHERE organization_id = p_org_id AND user_id = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Acesso negado a organizacao';
    END IF;

    SELECT jsonb_build_object(
        'activeWorkflows', (SELECT count(*) FROM public.workflows WHERE organization_id = p_org_id AND status IN ('active', 'running')),
        'runningWorkflows', (SELECT count(*) FROM public.workflows WHERE organization_id = p_org_id AND status = 'running'),
        'totalCompanies', (SELECT count(*) FROM public.companies WHERE organization_id = p_org_id),
        'enrichedCompanies', (SELECT count(*) FROM public.companies WHERE organization_id = p_org_id AND enriched = true),
        'qualifiedCompanies', (SELECT count(*) FROM public.companies WHERE organization_id = p_org_id AND ipc_score >= public.ipc_qualified_threshold()),
        'avgIpcScore', (SELECT COALESCE(ROUND(AVG(ipc_score)), 0) FROM public.companies WHERE organization_id = p_org_id AND ipc_score IS NOT NULL),
        'todayScrapeJobs', (SELECT count(*) FROM public.scrape_jobs WHERE organization_id = p_org_id AND created_at >= v_today),
        'totalScrapeJobs', (SELECT count(*) FROM public.scrape_jobs WHERE organization_id = p_org_id),
        'completedScrapeJobs', (SELECT count(*) FROM public.scrape_jobs WHERE organization_id = p_org_id AND status = 'completed'),
        'totalDeals', (SELECT count(*) FROM public.deals WHERE organization_id = p_org_id),
        'dealsValue', (SELECT COALESCE(SUM(value), 0) FROM public.deals WHERE organization_id = p_org_id),
        'totalApiKeys', (SELECT count(*) FROM public.api_keys WHERE organization_id = p_org_id),
        'totalWebhooks', (SELECT count(*) FROM public.webhooks WHERE organization_id = p_org_id)
    ) INTO result;

    RETURN result;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_dashboard_stats(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_dashboard_stats(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats(UUID) TO authenticated;