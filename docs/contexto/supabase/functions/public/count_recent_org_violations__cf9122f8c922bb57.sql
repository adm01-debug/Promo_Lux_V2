CREATE OR REPLACE FUNCTION public.count_recent_org_violations(_window_minutes integer DEFAULT 60)
 RETURNS TABLE(organization_id uuid, violation_count bigint, distinct_actors bigint, distinct_correlations bigint, top_tables jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH base AS (
    SELECT
      al.organization_id,
      al.actor_id,
      (al.new_data ->> 'kind') AS kind,
      (al.new_data ->> 'table') AS tbl,
      (al.new_data ->> 'correlation_id') AS correlation_id
    FROM public.audit_logs al
    WHERE al.table_name = '__org_violation'
      AND al.created_at >= now() - make_interval(mins => _window_minutes)
      AND (al.new_data ->> 'kind') = 'OrgMismatchError'
      AND al.organization_id IS NOT NULL
      -- A-011: devolvia as violacoes de TODAS as empresas (quem errou, em que
      -- tabela, quantas vezes). Cron e admin de plataforma continuam vendo tudo;
      -- usuario logado so ve a propria organizacao.
      AND (
        public.chamada_de_servico()
        OR public.has_role(auth.uid(), 'admin'::public.app_role)
        OR public.is_org_member(al.organization_id, auth.uid())
      )
  ),
  table_counts AS (
    SELECT organization_id, tbl, count(*) AS c
    FROM base WHERE tbl IS NOT NULL
    GROUP BY organization_id, tbl
  ),
  top_per_org AS (
    SELECT organization_id,
           jsonb_agg(jsonb_build_object('table', tbl, 'count', c) ORDER BY c DESC)
             FILTER (WHERE rn <= 5) AS top_tables
    FROM (
      SELECT organization_id, tbl, c,
             row_number() OVER (PARTITION BY organization_id ORDER BY c DESC) AS rn
      FROM table_counts
    ) t
    GROUP BY organization_id
  )
  SELECT
    b.organization_id,
    count(*)::bigint AS violation_count,
    count(DISTINCT b.actor_id)::bigint AS distinct_actors,
    count(DISTINCT b.correlation_id)::bigint AS distinct_correlations,
    COALESCE(tp.top_tables, '[]'::jsonb) AS top_tables
  FROM base b
  LEFT JOIN top_per_org tp ON tp.organization_id = b.organization_id
  GROUP BY b.organization_id, tp.top_tables;
$function$
