CREATE OR REPLACE FUNCTION public.public_api_evento_desassinatura(_key_hash text, _id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_auth RECORD;
  v_n    INTEGER;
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

  -- Desativa (nao apaga): o dispatcher deixa de entregar e o historico de
  -- entregas continua auditavel. Id malformado nao pode explodir a RPC.
  IF _id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN jsonb_build_object('status', 404, 'key_id', v_auth.key_id);
  END IF;

  UPDATE public.webhooks
     SET active = false, updated_at = now()
   WHERE id = _id::UUID
     AND organization_id = v_auth.organization_id
     AND deleted_at IS NULL;
  GET DIAGNOSTICS v_n = ROW_COUNT;

  RETURN jsonb_build_object(
    'status', CASE WHEN v_n > 0 THEN 200 ELSE 404 END,
    'key_id', v_auth.key_id,
    'organization_id', v_auth.organization_id
  );
END;
$function$
