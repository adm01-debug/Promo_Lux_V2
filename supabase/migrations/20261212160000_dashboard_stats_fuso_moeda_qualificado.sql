-- Composicao final de `get_dashboard_stats` (fecha tres pendencias de uma vez).
--
-- 1. Etapa 141: o card "Jobs hoje" contava desde 21:00 de ontem (horario de
--    Brasilia), nao desde a meia-noite. Causa: `v_today` era declarado
--    `timestamptz := (now() AT TIME ZONE 'America/Sao_Paulo')::date`; o cast
--    `date -> timestamptz` usa o fuso da sessao (UTC), entao 00:00 BRT virava
--    03:00 UTC e o comparador `created_at >= v_today` pegava 3h do dia anterior.
--    Agora `v_today` e `date` e o limite inferior e a meia-noite de Brasilia
--    como constante (sargavel, usa o indice de `created_at`).
-- 2. Item 120: receita do pipeline por moeda (`dealsValueByCurrency`), para o
--    card nao somar USD com BRL e rotular tudo como R$.
-- 3. Etapa 099: lead qualificado por `ipc_score >= 60`, igual ao
--    `QUALIFIED_SCORE_THRESHOLD` do front.
--
-- Sobrescreve as duas versoes anteriores (20261212070000 e 20261212130000):
-- como esta tem o carimbo maior, e a que vale no replay e na aplicacao.
CREATE OR REPLACE FUNCTION public.get_dashboard_stats(p_org_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    result JSONB;
    v_today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
    v_day_start timestamptz := (v_today::timestamp AT TIME ZONE 'America/Sao_Paulo');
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
        'todayScrapeJobs', (SELECT count(*) FROM public.scrape_jobs WHERE organization_id = p_org_id AND created_at >= v_day_start),
        'totalScrapeJobs', (SELECT count(*) FROM public.scrape_jobs WHERE organization_id = p_org_id),
        'completedScrapeJobs', (SELECT count(*) FROM public.scrape_jobs WHERE organization_id = p_org_id AND status = 'completed'),
        'totalDeals', (SELECT count(*) FROM public.deals WHERE organization_id = p_org_id AND deleted_at IS NULL),
        'dealsValue', (SELECT COALESCE(SUM(value), 0) FROM public.deals WHERE organization_id = p_org_id AND deleted_at IS NULL),
        'dealsValueByCurrency', (
            SELECT COALESCE(
                jsonb_agg(jsonb_build_object('currency', c.currency, 'total', c.total) ORDER BY c.total DESC),
                '[]'::jsonb
            )
            FROM (
                SELECT COALESCE(NULLIF(upper(btrim(currency)), ''), 'BRL') AS currency,
                       SUM(value) AS total
                  FROM public.deals
                 WHERE organization_id = p_org_id AND deleted_at IS NULL
                 GROUP BY 1
            ) c
        ),
        'totalApiKeys', (SELECT count(*) FROM public.api_keys WHERE organization_id = p_org_id AND deleted_at IS NULL),
        'totalWebhooks', (SELECT count(*) FROM public.webhooks WHERE organization_id = p_org_id AND deleted_at IS NULL)
    ) INTO result;

    RETURN result;
END;
$function$;