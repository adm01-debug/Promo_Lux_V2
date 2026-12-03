CREATE OR REPLACE FUNCTION public._org_credit_used(_org_id uuid, _provider text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(SUM(GREATEST(l.credits_charged, 0)), 0)::integer
  FROM public.lusha_credit_usage_log l
  WHERE _provider = 'lusha'
    AND l.organization_id = _org_id
    AND l.created_at >= public._utc_month_start();
$function$
