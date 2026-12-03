CREATE OR REPLACE FUNCTION public.evaluate_org_violation_alerts()
 RETURNS TABLE(organization_id uuid, threshold integer, window_minutes integer, cooldown_minutes integer, violation_count bigint, distinct_actors bigint, distinct_correlations bigint, top_tables jsonb, last_alert_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH settings AS (SELECT o.id AS organization_id,COALESCE(s.threshold,10) AS threshold,COALESCE(s.window_minutes,60) AS window_minutes,COALESCE(s.cooldown_minutes,30) AS cooldown_minutes,COALESCE(s.enabled,true) AS enabled FROM public.organizations o LEFT JOIN public.org_violation_alert_settings s ON s.organization_id=o.id),
  counts AS (SELECT * FROM public.count_recent_org_violations(60)),
  last_alerts AS (SELECT organization_id,max(triggered_at) AS last_alert_at FROM public.org_violation_alerts GROUP BY organization_id)
  SELECT s.organization_id,s.threshold,s.window_minutes,s.cooldown_minutes,c.violation_count,c.distinct_actors,c.distinct_correlations,c.top_tables,la.last_alert_at FROM settings s JOIN counts c ON c.organization_id=s.organization_id LEFT JOIN last_alerts la ON la.organization_id=s.organization_id WHERE s.enabled=true AND c.violation_count>=s.threshold AND (la.last_alert_at IS NULL OR la.last_alert_at<now()-make_interval(mins=>s.cooldown_minutes));
$function$
