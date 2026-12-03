CREATE OR REPLACE FUNCTION public.ipc_qualified_threshold()
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
AS $function$
  SELECT 60::integer;
$function$
