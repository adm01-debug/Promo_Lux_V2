CREATE OR REPLACE FUNCTION public.authenticate_api_key(_key_hash text, _limit integer DEFAULT NULL::integer)
 RETURNS TABLE(key_id uuid, user_id uuid, scopes text[], prefix text, organization_id uuid, allowed boolean, current_count integer, reset_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_key RECORD;
  v_window TIMESTAMPTZ := date_trunc('hour', now());
  v_count INTEGER;
  v_limit INTEGER;
BEGIN
  SELECT k.id, k.user_id, k.scopes, k.prefix, k.organization_id, k.interna
    INTO v_key
    FROM public.api_keys k
   WHERE k.key_hash = _key_hash
     AND k.active = true
     AND (k.expires_at IS NULL OR k.expires_at > now())
   LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  UPDATE public.api_keys SET last_used_at = now() WHERE id = v_key.id;

  -- Contador por chave: historico/telemetria.
  INSERT INTO public.api_rate_limits (api_key_id, window_start, count)
  VALUES (v_key.id, v_window, 1)
  ON CONFLICT (api_key_id, window_start)
  DO UPDATE SET count = public.api_rate_limits.count + 1, updated_at = now()
  RETURNING count INTO v_count;

  -- Contador que decide liberacao do cliente: a conta inteira, somando as chaves.
  IF NOT v_key.interna THEN
    INSERT INTO public.api_org_rate_limits (organization_id, window_start, count)
    VALUES (v_key.organization_id, v_window, 1)
    ON CONFLICT ON CONSTRAINT api_org_rate_limits_window_key
    DO UPDATE SET count = public.api_org_rate_limits.count + 1, updated_at = now()
    RETURNING count INTO v_count;
  END IF;

  v_limit := COALESCE(_limit, public.api_org_quota(v_key.organization_id), 600);

  RETURN QUERY SELECT
    v_key.id,
    v_key.user_id,
    v_key.scopes,
    v_key.prefix,
    v_key.organization_id,
    (v_count <= v_limit)::boolean,
    v_count,
    (v_window + interval '1 hour');
END;
$function$
