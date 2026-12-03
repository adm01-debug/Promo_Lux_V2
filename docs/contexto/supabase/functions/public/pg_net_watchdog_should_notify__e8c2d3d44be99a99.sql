CREATE OR REPLACE FUNCTION public.pg_net_watchdog_should_notify(_admin_id uuid, _cooldown_minutes integer DEFAULT 60)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT NOT EXISTS (SELECT 1 FROM public.notifications WHERE user_id = _admin_id AND title = 'pg_net degradado' AND created_at > now() - make_interval(mins => _cooldown_minutes));
$function$
