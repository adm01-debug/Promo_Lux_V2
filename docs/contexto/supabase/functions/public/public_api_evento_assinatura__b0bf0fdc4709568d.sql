CREATE OR REPLACE FUNCTION public.public_api_evento_assinatura(_key_hash text, _url text, _table_name text DEFAULT NULL::text, _action text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_auth RECORD;
  v_id   UUID;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);
  IF v_auth.key_id IS NULL THEN RETURN jsonb_build_object('status', 401); END IF;
  IF v_auth.allowed IS NOT TRUE THEN
    RETURN jsonb_build_object('status', 429,
      'current_count', v_auth.current_count, 'reset_at', v_auth.reset_at);
  END IF;
  IF v_auth.organization_id IS NULL THEN
    RETURN jsonb_build_object('status', 400);
  END IF;

  IF NOT public.public_api_url_publica(_url) THEN
    RETURN jsonb_build_object('status', 400);
  END IF;

  -- Uma assinatura por (organizacao, url): o Zapier reenvia o subscribe ao
  -- religar um Zap e nao pode virar webhook duplicado. Reaproveita a tabela
  -- `webhooks` que o dispatcher ja consome (`webhook-dispatcher`, cron 1 min,
  -- HMAC com `secret`), em vez de criar um segundo caminho de entrega.
  SELECT id INTO v_id
    FROM public.webhooks
   WHERE organization_id = v_auth.organization_id
     AND url = _url
     AND deleted_at IS NULL
   LIMIT 1;

  IF v_id IS NOT NULL THEN
    UPDATE public.webhooks
       SET active = true, updated_at = now()
     WHERE id = v_id;
  ELSE
    INSERT INTO public.webhooks (user_id, organization_id, name, url, events, active)
    VALUES (
      v_auth.user_id,
      v_auth.organization_id,
      'API publica: ' || split_part(regexp_replace(_url, '^[a-zA-Z]+://', ''), '/', 1),
      _url,
      ARRAY['create', 'update', 'delete'],
      true
    )
    RETURNING id INTO v_id;
  END IF;

  RETURN jsonb_build_object(
    'status', 200,
    'assinatura', jsonb_build_object(
      'id', v_id,
      'url', _url,
      'table', _table_name,
      'action', _action
    ),
    'key_id', v_auth.key_id,
    'organization_id', v_auth.organization_id
  );
END;
$function$
