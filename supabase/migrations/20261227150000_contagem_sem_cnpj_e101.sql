-- E101 (G02-D8): contagem de empresas sem CNPJ no painel de filtros.
--
-- A rotina de reenfileiramento (`reenfileira_cnpj_vencido`) so pega empresa com
-- CNPJ de 14 digitos. Empresa sem CNPJ fica fora - e em 2026-12-27 o banco do
-- projeto tinha 90 empresas e apenas 5 com CNPJ. Ou seja: 85 empresas invisiveis
-- para o enriquecimento e para o envio ao Singu.
--
-- A tela precisa do numero exato ao lado do filtro "Sem CNPJ" (a contagem em
-- memoria so existe no modo demonstracao, porque a lista e paginada de 20 em 20).
--
-- A regra de "sem CNPJ" aqui e a mesma do front (`semCnpj` em CompaniesView e companyFacets): 14 digitos
-- depois de tirar a pontuacao. Vazio conta como sem CNPJ.
--
-- `SECURITY INVOKER` pelo mesmo motivo da 20261217040000: a contagem tem que ser
-- exatamente o que a RLS deixa a pessoa ver.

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
      coalesce(c.lifecycle_stage, 'lead') AS estagio,
      length(regexp_replace(coalesce(c.cnpj, ''), '\D', '', 'g')) = 14 AS tem_cnpj
    FROM public.companies c
    WHERE c.organization_id = p_org_id
      AND c.deleted_at IS NULL
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM base),
    'enriquecidas', (SELECT count(*) FROM base WHERE enriquecida),
    'semCnpj', (SELECT count(*) FROM base WHERE NOT tem_cnpj),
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
    'faixas', jsonb_build_object(
      '90+', (SELECT count(*) FROM base WHERE nota >= 90),
      '75-89', (SELECT count(*) FROM base WHERE nota >= 75 AND nota < 90),
      '60-74', (SELECT count(*) FROM base WHERE nota >= 60 AND nota < 75),
      '<60', (SELECT count(*) FROM base WHERE nota < 60)
    )
  );
$function$;

COMMENT ON FUNCTION public.company_facet_counts(uuid) IS
  'A-106 + E101: contagens exatas do painel de filtros de empresas (setor, cidade, fonte, estagio, faixa de nota, sem CNPJ). SECURITY INVOKER: respeita a RLS de companies.';

REVOKE ALL ON FUNCTION public.company_facet_counts(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_facet_counts(uuid) TO authenticated, service_role;