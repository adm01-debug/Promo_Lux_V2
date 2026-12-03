CREATE OR REPLACE FUNCTION public.sla_deadline(_created_at timestamp with time zone, _sla_seconds integer)
 RETURNS timestamp with time zone
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
  SELECT _created_at + make_interval(secs => COALESCE(_sla_seconds, 300));
$function$
