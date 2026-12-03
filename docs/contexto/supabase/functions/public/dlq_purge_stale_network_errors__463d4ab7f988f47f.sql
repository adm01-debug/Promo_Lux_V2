CREATE OR REPLACE FUNCTION public.dlq_purge_stale_network_errors(_days integer DEFAULT 30)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_deleted INT;
BEGIN WITH del AS (DELETE FROM public.scrape_dead_letter WHERE replayed_at IS NULL AND failed_at<now()-(_days||' days')::INTERVAL AND last_error ILIKE 'network_error%' RETURNING 1) SELECT COUNT(*) INTO v_deleted FROM del; RETURN v_deleted; END;
$function$
