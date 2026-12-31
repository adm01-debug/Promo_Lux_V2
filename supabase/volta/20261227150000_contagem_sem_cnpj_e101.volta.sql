-- Desfazer da 20261227150000_contagem_sem_cnpj_e101 (E101). Gerado por conferir-entrega.py a partir da estrutura real do banco; o laudo atestou que devolve o original.
\set ON_ERROR_STOP on
BEGIN;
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
COMMIT;
