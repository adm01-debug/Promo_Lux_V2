CREATE OR REPLACE FUNCTION public.worker_should_run(_worker text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_next TIMESTAMPTZ;
BEGIN
  SELECT next_run_at INTO v_next FROM public.scrape_worker_state WHERE worker_name = _worker FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.scrape_worker_state(worker_name, next_run_at) VALUES (_worker, now()) ON CONFLICT (worker_name) DO NOTHING;
    RETURN TRUE;
  END IF;
  RETURN now() >= v_next;
END;
$function$
