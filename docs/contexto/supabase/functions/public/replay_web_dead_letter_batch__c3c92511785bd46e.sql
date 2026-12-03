CREATE OR REPLACE FUNCTION public.replay_web_dead_letter_batch(_organization_id uuid DEFAULT NULL::uuid, _limit integer DEFAULT 200)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_user UUID:=auth.uid(); v_dlq public.web_scrape_dead_letter; v_count INTEGER:=0; v_payload JSONB;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  IF _organization_id IS NOT NULL AND NOT public.is_org_member(_organization_id,v_user) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  FOR v_dlq IN SELECT d.* FROM public.web_scrape_dead_letter d WHERE d.replayed_at IS NULL AND (_organization_id IS NULL OR d.organization_id=_organization_id) AND public.is_org_member(d.organization_id,v_user) ORDER BY d.failed_at ASC LIMIT GREATEST(_limit,1) FOR UPDATE SKIP LOCKED LOOP
    v_payload:=v_dlq.payload;
    INSERT INTO public.web_scrape_queue (organization_id,user_id,url,formats,extract_schema,wait_for_ms,max_bytes,config_hash,trace_id,next_run_at)
    VALUES (v_dlq.organization_id,v_dlq.user_id,v_dlq.url,COALESCE(ARRAY(SELECT jsonb_array_elements_text(v_payload->'formats')),ARRAY['markdown']),v_payload->'extract_schema',COALESCE((v_payload->>'wait_for_ms')::INTEGER,0),COALESCE((v_payload->>'max_bytes')::INTEGER,2097152),encode(gen_random_bytes(16),'hex'),COALESCE(v_dlq.trace_id,gen_random_uuid()),now());
    UPDATE public.web_scrape_dead_letter SET replayed_at=now() WHERE id=v_dlq.id;
    v_count:=v_count+1;
  END LOOP;
  RETURN v_count;
END;
$function$
