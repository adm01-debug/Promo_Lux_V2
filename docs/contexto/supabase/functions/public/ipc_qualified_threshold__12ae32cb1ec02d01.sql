CREATE OR REPLACE FUNCTION public.ipc_qualified_threshold()
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT 60::integer;
$function$
