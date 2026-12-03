CREATE OR REPLACE FUNCTION public.get_public_uptime(_days integer DEFAULT 30)
 RETURNS TABLE(day date, events integer, failures integer, uptime_pct numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    date_trunc('day', created_at)::date as day,
    count(*)::integer as events,
    count(*) filter (where status in ('failed','dead'))::integer as failures,
    round(
      100.0 * count(*) filter (where status not in ('failed','dead'))
      / nullif(count(*), 0),
      2
    ) as uptime_pct
  from public.automation_execution_logs
  where created_at >= now() - make_interval(days => greatest(1, least(coalesce(_days, 30), 90)))
  group by 1
  order by 1;
$function$
