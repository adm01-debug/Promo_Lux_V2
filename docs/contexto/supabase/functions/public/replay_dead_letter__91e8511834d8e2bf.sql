CREATE OR REPLACE FUNCTION public.replay_dead_letter(_dlq_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_dlq public.scrape_dead_letter; v_new UUID;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  SELECT * INTO v_dlq FROM public.scrape_dead_letter WHERE id=_dlq_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item não encontrado'; END IF;
  IF NOT public.is_org_member(v_dlq.organization_id, auth.uid()) THEN RAISE EXCEPTION 'Acesso negado à organização'; END IF;
  IF v_dlq.replayed_at IS NOT NULL THEN RAISE EXCEPTION 'Item já reprocessado'; END IF;
  INSERT INTO public.scrape_queue (organization_id, user_id, scrape_job_id, source, payload, next_run_at)
  VALUES (v_dlq.organization_id, v_dlq.user_id, v_dlq.scrape_job_id, v_dlq.source, v_dlq.payload, now()) RETURNING id INTO v_new;
  UPDATE public.scrape_dead_letter SET replayed_at=now() WHERE id=_dlq_id;
  IF v_dlq.scrape_job_id IS NOT NULL THEN UPDATE public.scrape_jobs SET status='pending', error_message=NULL, updated_at=now() WHERE id=v_dlq.scrape_job_id; END IF;
  RETURN v_new;
END;
$function$
