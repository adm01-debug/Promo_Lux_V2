CREATE OR REPLACE FUNCTION public.check_api_key_rate_limit(_api_key_id uuid, _limit integer DEFAULT 100)
 RETURNS TABLE(allowed boolean, current_count integer, reset_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_window TIMESTAMPTZ := date_trunc('hour', now());
  v_count INTEGER;
BEGIN
  IF _api_key_id IS NULL THEN
    RAISE EXCEPTION 'api_key_id é obrigatório';
  END IF;

  INSERT INTO public.api_rate_limits (api_key_id, window_start, count)
  VALUES (_api_key_id, v_window, 1)
  ON CONFLICT (api_key_id, window_start)
  DO UPDATE SET count = public.api_rate_limits.count + 1, updated_at = now()
  RETURNING count INTO v_count;

  RETURN QUERY SELECT (v_count <= _limit)::boolean, v_count, (v_window + interval '1 hour');
END;
$function$
