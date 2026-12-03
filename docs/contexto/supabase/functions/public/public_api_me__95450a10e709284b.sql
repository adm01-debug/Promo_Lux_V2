CREATE OR REPLACE FUNCTION public.public_api_me(_key_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_auth RECORD;
  v_key  RECORD;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);

  IF v_auth.key_id IS NULL THEN
    RETURN jsonb_build_object('status', 401);
  END IF;

  IF v_auth.allowed IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'status', 429,
      'current_count', v_auth.current_count,
      'reset_at', v_auth.reset_at
    );
  END IF;

  SELECT k.id, k.name, k.prefix, k.scopes, k.active, k.expires_at,
         k.last_used_at, k.created_at, k.organization_id
    INTO v_key
    FROM public.api_keys k
   WHERE k.id = v_auth.key_id;

  IF v_key.id IS NULL THEN
    RETURN jsonb_build_object('status', 404);
  END IF;

  RETURN jsonb_build_object(
    'status', 200,
    'key', jsonb_build_object(
      'id', v_key.id,
      'name', v_key.name,
      'prefix', v_key.prefix,
      'scopes', v_key.scopes,
      'active', v_key.active,
      'expires_at', v_key.expires_at,
      'last_used_at', v_key.last_used_at,
      'created_at', v_key.created_at,
      'organization_id', v_key.organization_id
    ),
    'key_id', v_auth.key_id,
    'user_id', v_auth.user_id,
    'prefix', v_auth.prefix,
    'organization_id', v_auth.organization_id
  );
END;
$function$
