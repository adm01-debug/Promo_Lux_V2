-- A-106: as contagens do painel de filtros de empresas eram aproximadas.
--
-- `CompaniesView.tsx` lia uma AMOSTRA de no máximo 5.000 empresas
-- (`TETO_AMOSTRA_FACETAS`) e contava setor, cidade, fonte, faixa de nota e
-- estágio no navegador, porque o PostgREST não agrupa. Acima de 5.000 a tela
-- mostrava um aviso, mas os números ao lado de cada filtro continuavam errados
-- — e ainda custava baixar 5.000 linhas a cada abertura da tela.
--
-- A função agrupa no banco e devolve as contagens exatas.
--
-- `SECURITY INVOKER` de propósito (sem SECURITY DEFINER): assim a RLS de
-- `public.companies` vale para quem chamou e a contagem é exatamente o que a
-- pessoa consegue ver na lista. Com DEFINER, o painel poderia contar empresa
-- que a própria lista esconde.
--
-- `cidade` repete o que o front fazia (`getCity`: texto antes da primeira
-- vírgula) para que o valor do filtro continue casando.

CREATE OR REPLACE FUNCTION public.company_facet_counts(p_org_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  WITH base AS (
    SELECT
      coalesce(nullif(btrim(c.sector), ''), '—') AS setor,
      coalesce(nullif(btrim(split_part(coalesce(c.location, ''), ',', 1)), ''), '—') AS cidade,
      coalesce(nullif(btrim(c.source), ''), 'manual') AS fonte,
      coalesce(c.enriched, false) AS enriquecida,
      coalesce(c.ipc_score, 0) AS nota,
      coalesce(c.lifecycle_stage, 'lead') AS estagio
    FROM public.companies c
    WHERE c.organization_id = p_org_id
      AND c.deleted_at IS NULL
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM base),
    'enriquecidas', (SELECT count(*) FROM base WHERE enriquecida),
    'setores', coalesce((
      SELECT jsonb_agg(jsonb_build_object('valor', setor, 'total', n) ORDER BY n DESC, setor)
      FROM (SELECT setor, count(*) AS n FROM base GROUP BY setor) s
    ), '[]'::jsonb),
    'cidades', coalesce((
      SELECT jsonb_agg(jsonb_build_object('valor', cidade, 'total', n) ORDER BY n DESC, cidade)
      FROM (SELECT cidade, count(*) AS n FROM base GROUP BY cidade) s
    ), '[]'::jsonb),
    'fontes', coalesce((
      SELECT jsonb_agg(jsonb_build_object('valor', fonte, 'total', n) ORDER BY n DESC, fonte)
      FROM (SELECT fonte, count(*) AS n FROM base GROUP BY fonte) s
    ), '[]'::jsonb),
    'estagios', coalesce((
      SELECT jsonb_agg(jsonb_build_object('valor', estagio, 'total', n) ORDER BY n DESC, estagio)
      FROM (SELECT estagio, count(*) AS n FROM base GROUP BY estagio) s
    ), '[]'::jsonb),
    -- Mesmas faixas de `getScoreRange` no front.
    'faixas', jsonb_build_object(
      '90+', (SELECT count(*) FROM base WHERE nota >= 90),
      '75-89', (SELECT count(*) FROM base WHERE nota >= 75 AND nota < 90),
      '60-74', (SELECT count(*) FROM base WHERE nota >= 60 AND nota < 75),
      '<60', (SELECT count(*) FROM base WHERE nota < 60)
    )
  );
$function$;

COMMENT ON FUNCTION public.company_facet_counts(uuid) IS
  'A-106: contagens exatas do painel de filtros de empresas (setor, cidade, fonte, estagio, faixa de nota). SECURITY INVOKER: respeita a RLS de companies.';

REVOKE ALL ON FUNCTION public.company_facet_counts(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_facet_counts(uuid) TO authenticated, service_role;
