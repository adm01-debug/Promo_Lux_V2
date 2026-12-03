CREATE OR REPLACE FUNCTION public.enrichment_funnel_counts()
 RETURNS TABLE(total bigint, enriched bigint, high_score bigint, qualified bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT
    COUNT(*)::BIGINT AS total,
    COUNT(*) FILTER (WHERE enriched = true)::BIGINT AS enriched,
    COUNT(*) FILTER (WHERE ipc_score >= 60)::BIGINT AS high_score,
    COUNT(*) FILTER (WHERE ipc_score >= public.ipc_qualified_threshold())::BIGINT AS qualified
  FROM public.companies
  WHERE deleted_at IS NULL;
$function$
