CREATE OR REPLACE FUNCTION public.claim_web_scrape_tasks(_limit integer DEFAULT 8, _worker text DEFAULT 'web-worker'::text)
 RETURNS SETOF web_scrape_queue
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'Somente o worker do sistema pode reservar tarefas'; END IF;
  RETURN QUERY
  WITH due AS (SELECT q.id FROM public.web_scrape_queue q WHERE q.status = 'queued' AND q.next_run_at <= now() ORDER BY (public.sla_deadline(q.created_at, q.sla_seconds) <= now() + interval '30 seconds') DESC, q.priority DESC, public.sla_deadline(q.created_at, q.sla_seconds) ASC, q.next_run_at ASC LIMIT GREATEST(_limit, 1) FOR UPDATE SKIP LOCKED)
  UPDATE public.web_scrape_queue q SET status = 'processing', locked_at = now(), locked_by = _worker, attempts = q.attempts + 1, updated_at = now() FROM due WHERE q.id = due.id RETURNING q.*;
END;
$function$
