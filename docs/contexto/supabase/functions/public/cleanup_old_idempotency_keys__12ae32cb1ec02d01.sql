CREATE OR REPLACE FUNCTION public.cleanup_old_idempotency_keys()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN DELETE FROM public.idempotency_keys WHERE created_at < now() - interval '24 hours'; RETURN NULL; END;
$function$
