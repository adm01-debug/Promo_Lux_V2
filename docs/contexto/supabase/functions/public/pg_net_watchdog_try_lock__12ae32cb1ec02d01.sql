CREATE OR REPLACE FUNCTION public.pg_net_watchdog_try_lock()
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT pg_try_advisory_xact_lock(hashtext('pg_net_watchdog'));
$function$
