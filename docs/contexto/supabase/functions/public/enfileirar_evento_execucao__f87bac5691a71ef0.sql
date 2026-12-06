CREATE OR REPLACE FUNCTION public.enfileirar_evento_execucao(_organization_id uuid, _event text, _payload jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
  wh record;
BEGIN
  IF _organization_id IS NULL OR _event IS NULL THEN
    RETURN 0;
  END IF;

  FOR wh IN
    SELECT id, user_id FROM public.webhooks
    WHERE organization_id = _organization_id
      AND active = true
      AND _event = ANY(events)
  LOOP
    INSERT INTO public.webhook_deliveries (user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
    VALUES (wh.user_id, _organization_id, wh.id, _event, _payload, 'pending', now());
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END $function$
