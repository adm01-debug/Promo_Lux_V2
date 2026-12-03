CREATE OR REPLACE FUNCTION public.default_sla_seconds(_queue_kind text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT sla_seconds FROM public.queue_sla_defaults WHERE queue_kind = _queue_kind),
    300
  );
$function$
