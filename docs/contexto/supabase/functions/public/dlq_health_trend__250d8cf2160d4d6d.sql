CREATE OR REPLACE FUNCTION public.dlq_health_trend(_hours integer DEFAULT 48)
 RETURNS TABLE(captured_at timestamp with time zone, pending_items bigint, total_items bigint, replayed_items bigint, oldest_pending_age_secs numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT s.captured_at,s.pending_items,s.total_items,s.replayed_items,s.oldest_pending_age_secs FROM public.dlq_health_snapshots s WHERE auth.uid() IS NOT NULL AND public.is_org_member(s.organization_id,auth.uid()) AND s.captured_at>=now()-make_interval(hours=>GREATEST(_hours,1)) ORDER BY s.captured_at ASC;
$function$
