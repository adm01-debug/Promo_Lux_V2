CREATE OR REPLACE FUNCTION public.worker_report_batch(_worker text, _size integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_empty INT; v_delay_secs INT;
BEGIN
  IF _size > 0 THEN
    UPDATE public.scrape_worker_state SET consecutive_empty_batches = 0, last_batch_size = _size, last_run_at = now(), next_run_at = now(), updated_at = now() WHERE worker_name = _worker;
  ELSE
    UPDATE public.scrape_worker_state SET consecutive_empty_batches = LEAST(consecutive_empty_batches + 1, 8), last_batch_size = 0, last_run_at = now(), updated_at = now() WHERE worker_name = _worker RETURNING consecutive_empty_batches INTO v_empty;
    v_delay_secs := LEAST(20 * POWER(2, GREATEST(v_empty - 1, 0))::INT, 300);
    UPDATE public.scrape_worker_state SET next_run_at = now() + (v_delay_secs || ' seconds')::INTERVAL WHERE worker_name = _worker;
  END IF;
END;
$function$
