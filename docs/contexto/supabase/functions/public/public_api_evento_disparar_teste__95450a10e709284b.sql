CREATE OR REPLACE FUNCTION public.public_api_evento_disparar_teste(_key_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_auth RECORD;
  v_n    INTEGER := 0;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);
  IF v_auth.key_id IS NULL THEN RETURN jsonb_build_object('status', 401); END IF;
  IF v_auth.allowed IS NOT TRUE THEN
    RETURN jsonb_build_object('status', 429,
      'current_count', v_auth.current_count, 'reset_at', v_auth.reset_at);
  END IF;
  IF v_auth.organization_id IS NULL THEN
    RETURN jsonb_build_object('status', 404);
  END IF;

  -- Enfileira no MESMO formato que os triggers de evento gravam, para o
  -- dispatcher entregar com o mesmo HMAC e o mesmo retry.
  INSERT INTO public.webhook_deliveries
    (user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
  SELECT w.user_id,
         w.organization_id,
         w.id,
         'webhook.test',
         jsonb_build_object(
           'event', 'webhook.test',
           'sample', true,
           'data', jsonb_build_object(
             'message', 'Entrega de teste solicitada pela API publica.',
             'organization_id', w.organization_id
           ),
           'timestamp', now()
         ),
         'pending',
         now()
    FROM public.webhooks w
   WHERE w.organization_id = v_auth.organization_id
     AND w.active = true
     AND w.deleted_at IS NULL;
  GET DIAGNOSTICS v_n = ROW_COUNT;

  RETURN jsonb_build_object(
    'status', CASE WHEN v_n > 0 THEN 200 ELSE 404 END,
    'entregues', v_n,
    'key_id', v_auth.key_id,
    'organization_id', v_auth.organization_id
  );
END;
$function$
