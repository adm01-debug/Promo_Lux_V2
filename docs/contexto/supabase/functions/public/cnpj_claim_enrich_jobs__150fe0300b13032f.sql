CREATE OR REPLACE FUNCTION public.cnpj_claim_enrich_jobs(_limit integer DEFAULT 10)
 RETURNS SETOF cnpj_enrich_queue
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH picked AS (SELECT id FROM public.cnpj_enrich_queue WHERE status = 'pending' AND next_retry_at <= now() ORDER BY next_retry_at LIMIT _limit FOR UPDATE SKIP LOCKED)
  UPDATE public.cnpj_enrich_queue q SET status = 'processing', attempts = q.attempts + 1, updated_at = now() FROM picked WHERE q.id = picked.id RETURNING q.*;
END;
$function$
