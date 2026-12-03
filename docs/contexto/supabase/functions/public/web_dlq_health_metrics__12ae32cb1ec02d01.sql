CREATE OR REPLACE FUNCTION public.web_dlq_health_metrics()
 RETURNS TABLE(total_items bigint, pending_items bigint, replayed_items bigint, oldest_pending_age_secs numeric, added_last_24h bigint, replayed_last_24h bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH scoped AS (SELECT d.* FROM public.web_scrape_dead_letter d WHERE auth.uid() IS NOT NULL AND public.is_org_member(d.organization_id,auth.uid()))
  SELECT count(*)::BIGINT, count(*) FILTER (WHERE replayed_at IS NULL)::BIGINT, count(*) FILTER (WHERE replayed_at IS NOT NULL)::BIGINT, COALESCE(EXTRACT(EPOCH FROM (now()-min(failed_at) FILTER (WHERE replayed_at IS NULL))),0)::NUMERIC, count(*) FILTER (WHERE failed_at>=now()-interval'24 hours')::BIGINT, count(*) FILTER (WHERE replayed_at>=now()-interval'24 hours')::BIGINT FROM scoped;
$function$
