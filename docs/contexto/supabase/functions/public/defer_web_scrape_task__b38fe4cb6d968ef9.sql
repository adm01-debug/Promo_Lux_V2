CREATE OR REPLACE FUNCTION public.defer_web_scrape_task(_id uuid, _delay_secs integer DEFAULT 60, _reason text DEFAULT 'circuit_open'::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'Somente o worker do sistema pode adiar tarefas'; END IF;
  UPDATE public.web_scrape_queue SET status = 'queued', attempts = GREATEST(attempts - 1, 0), last_error = concat('deferred: ', _reason), next_run_at = now() + make_interval(secs => GREATEST(_delay_secs, 1)), locked_at = NULL, locked_by = NULL, updated_at = now() WHERE id = _id;
END;
$function$
