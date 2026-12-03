CREATE OR REPLACE FUNCTION public.reap_stuck_campaign_messages(p_stale_after_seconds integer DEFAULT 3600)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count INT := 0;
BEGIN
  WITH stuck AS (
    SELECT m.id
      FROM public.campaign_messages m
     WHERE m.delivery_status = 'sending'
       AND COALESCE(m.sending_started_at, m.created_at)
           < now() - make_interval(secs => p_stale_after_seconds)
     FOR UPDATE SKIP LOCKED
  )
  UPDATE public.campaign_messages m
     SET delivery_status = 'needs_review',
         send_error = COALESCE(m.send_error || ' | ', '') ||
           '[reaper] envio preso em sending por mais de ' ||
           p_stale_after_seconds || 's — enviado para revisao humana, NAO reenviado automaticamente'
   WHERE m.id IN (SELECT id FROM stuck);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$
