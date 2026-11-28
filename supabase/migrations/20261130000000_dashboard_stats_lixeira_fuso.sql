-- Etapas 122 (G31-4) e 141 (G33-1): o painel contava registros na lixeira e
-- errava o "hoje" no fuso de Brasilia.
--
-- As duas viram a mesma migration de proposito: e a mesma funcao, e substituir
-- get_dashboard_stats duas vezes seguidas so criaria risco de a segunda nao
-- rodar por algum motivo.
--
-- Efeito visivel para o dono: os contadores do painel VAO CAIR, porque passam a
-- ignorar empresas, negocios, fluxos, raspagens, chaves e webhooks que estao na
-- lixeira (deleted_at preenchido). Nao e regressao: e a contagem certa.
--
-- Fuso: o "hoje" usava CURRENT_DATE em UTC, entao das 21h a meia-noite de
-- Brasilia o painel mostrava zero raspagens do dia mesmo tendo rodado. Agora o
-- dia e calculado em America/Sao_Paulo. Premissa: a base atende o Brasil; se
-- algum dia atender outros fusos, o fuso deve vir da organizacao.

CREATE OR REPLACE FUNCTION public.get_dashboard_stats(p_org_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
        'qualifiedCompanies', (SELECT count(*) FROM public.companies WHERE organization_id = p_org_id AND ipc_score >= 75 AND deleted_at IS NULL),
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
$$;

COMMENT ON FUNCTION public.get_dashboard_stats(uuid) IS
  'Etapas 122 e 141: contadores do painel ignoram a lixeira (deleted_at) e calculam o dia em America/Sao_Paulo.';

-- A assinatura e a mesma; regrantar garante que recriar a funcao nao perdeu
-- privilegio (etapas anteriores revogaram de anon/PUBLIC de proposito).
REVOKE EXECUTE ON FUNCTION public.get_dashboard_stats(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_dashboard_stats(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats(uuid) TO authenticated, service_role;