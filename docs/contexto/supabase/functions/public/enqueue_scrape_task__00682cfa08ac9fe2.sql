CREATE OR REPLACE FUNCTION public.enqueue_scrape_task(_scrape_job_id uuid, _source text DEFAULT 'gmaps'::text, _payload jsonb DEFAULT '{}'::jsonb, _max_attempts integer DEFAULT 5, _priority integer DEFAULT 0)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_user UUID := auth.uid(); v_org UUID; v_id UUID;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  IF _scrape_job_id IS NOT NULL THEN SELECT organization_id INTO v_org FROM public.scrape_jobs WHERE id = _scrape_job_id; END IF;
  v_org := COALESCE(v_org, public.default_org_for_current_user());
  IF v_org IS NULL OR NOT public.is_org_member(v_org, v_user) THEN RAISE EXCEPTION 'Acesso negado à organização'; END IF;
  INSERT INTO public.scrape_queue (organization_id, user_id, scrape_job_id, source, payload, max_attempts, priority, next_run_at)
  VALUES (v_org, v_user, _scrape_job_id, _source, COALESCE(_payload,'{}'), GREATEST(_max_attempts, 1), _priority, now()) RETURNING id INTO v_id;
  RETURN v_id;
END;
$function$
