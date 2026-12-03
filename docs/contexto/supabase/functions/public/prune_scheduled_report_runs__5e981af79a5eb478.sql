CREATE OR REPLACE FUNCTION public.prune_scheduled_report_runs(_retention_days integer DEFAULT 180)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_count integer := 0;
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    raise exception 'prune_scheduled_report_runs: admin only';
  end if;

  with del as (
    delete from public.scheduled_report_runs
    where created_at < now() - make_interval(days => _retention_days)
    returning 1
  )
  select count(*) into v_count from del;

  return v_count;
end;
$function$
