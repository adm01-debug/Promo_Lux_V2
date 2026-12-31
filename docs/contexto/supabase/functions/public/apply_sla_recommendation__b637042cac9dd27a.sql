CREATE OR REPLACE FUNCTION public.apply_sla_recommendation(p_queue_kind text, p_hours integer DEFAULT 168)
 RETURNS queue_sla_defaults
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_rec record; v_row public.queue_sla_defaults;
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF NOT public.has_role(auth.uid(),'admin'::app_role) THEN RAISE EXCEPTION 'forbidden: admin role required'; END IF;
  IF p_queue_kind NOT IN ('scrape','web','instagram') THEN RAISE EXCEPTION 'invalid queue_kind: %', p_queue_kind; END IF;
  SELECT * INTO v_rec FROM public.sla_recommendations(GREATEST(1,LEAST(720,COALESCE(p_hours,168)))) WHERE queue_kind=p_queue_kind;
  IF v_rec IS NULL OR v_rec.recommended_sla_seconds IS NULL THEN RAISE EXCEPTION 'no recommendation available for queue %', p_queue_kind; END IF;
  IF v_rec.verdict='insufficient_data' THEN RAISE EXCEPTION 'insufficient sample for queue %', p_queue_kind; END IF;
  INSERT INTO public.queue_sla_defaults (queue_kind,sla_seconds,source,last_applied_at) VALUES (p_queue_kind,v_rec.recommended_sla_seconds,'recommendation',now()) ON CONFLICT (queue_kind) DO UPDATE SET sla_seconds=EXCLUDED.sla_seconds,source='recommendation',last_applied_at=now() RETURNING * INTO v_row;
  RETURN v_row;
END;
$function$
