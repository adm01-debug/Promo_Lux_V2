CREATE OR REPLACE FUNCTION public.prune_auth_rate_limits()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
BEGIN
    DELETE FROM public.auth_rate_limits WHERE last_attempt < now() - INTERVAL '24 hours';
END;
$function$
