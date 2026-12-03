CREATE OR REPLACE FUNCTION public.dlq_top_reasons(_limit integer DEFAULT 10)
 RETURNS TABLE(failure_reason text, occurrences bigint, first_seen timestamp with time zone, last_seen timestamp with time zone, sample_error text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(substring(last_error FROM '^([a-zA-Z_0-9]+)'),'unknown'), COUNT(*), MIN(failed_at), MAX(failed_at), (array_agg(last_error ORDER BY failed_at DESC))[1] FROM public.scrape_dead_letter WHERE replayed_at IS NULL AND organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id=auth.uid()) GROUP BY 1 ORDER BY 2 DESC LIMIT _limit;
$function$
