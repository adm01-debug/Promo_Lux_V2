CREATE OR REPLACE FUNCTION public.check_org_function_rate_limit(_function_name text, _scope_kind text, _scope_id uuid, _limit integer)
 RETURNS TABLE(allowed boolean, current_count integer, reset_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_window TIMESTAMPTZ := date_trunc('hour', now());
  v_count  INTEGER;
BEGIN
  IF _function_name IS NULL OR _scope_id IS NULL OR _limit IS NULL OR _limit < 1 THEN
    RAISE EXCEPTION 'check_org_function_rate_limit: argumentos obrigatorios ausentes';
  END IF;

  IF _scope_kind NOT IN ('organization', 'user') THEN
    RAISE EXCEPTION 'check_org_function_rate_limit: scope_kind invalido: %', _scope_kind;
  END IF;

  INSERT INTO public.org_function_rate_limits (function_name, scope_kind, scope_id, window_start, count)
  VALUES (_function_name, _scope_kind, _scope_id, v_window, 1)
  ON CONFLICT ON CONSTRAINT org_function_rate_limits_window_key
  DO UPDATE SET count = public.org_function_rate_limits.count + 1, updated_at = now()
  RETURNING public.org_function_rate_limits.count INTO v_count;

  -- Janela nova: aproveita para apagar o historico velho deste escopo.
  IF v_count = 1 THEN
    DELETE FROM public.org_function_rate_limits
     WHERE function_name = _function_name
       AND scope_kind = _scope_kind
       AND scope_id = _scope_id
       AND window_start < v_window - interval '7 days';
  END IF;

  RETURN QUERY SELECT (v_count <= _limit)::boolean, v_count, (v_window + interval '1 hour');
END;
$function$
