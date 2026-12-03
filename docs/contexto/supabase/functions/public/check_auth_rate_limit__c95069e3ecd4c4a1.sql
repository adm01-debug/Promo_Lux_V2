CREATE OR REPLACE FUNCTION public.check_auth_rate_limit(p_identifier text, p_max_attempts integer DEFAULT 5, p_window_minutes integer DEFAULT 15)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_key text := left(btrim(coalesce(p_identifier, '')), 254);
  v_prev_attempts integer;
  v_prev_last timestamptz;
  v_prev_locked timestamptz;
  v_attempts integer;
  v_locked_until timestamptz;
  v_already_locked boolean;
  v_now timestamptz := now();
  v_window interval := make_interval(mins => p_window_minutes);
BEGIN
  IF v_key = '' THEN
    RAISE EXCEPTION 'identifier obrigatorio' USING ERRCODE = '22023';
  END IF;

  -- Cria a chave sem contar tentativa; se ja existir, nao mexe.
  INSERT INTO public.auth_rate_limits (identifier, attempts, last_attempt)
  VALUES (v_key, 0, NULL)
  ON CONFLICT (identifier) DO NOTHING;

  SELECT attempts, last_attempt, locked_until
    INTO v_prev_attempts, v_prev_last, v_prev_locked
    FROM public.auth_rate_limits
   WHERE identifier = v_key
     FOR UPDATE;

  v_already_locked := COALESCE(v_prev_locked > v_now, false);

  IF v_already_locked THEN
    -- Nao conta de novo: senao o bloqueio se estenderia a cada request negada.
    v_attempts := v_prev_attempts;
    v_locked_until := v_prev_locked;
  ELSE
    IF v_prev_last IS NULL OR v_prev_last < v_now - v_window THEN
      v_attempts := 1;
    ELSE
      v_attempts := v_prev_attempts + 1;
    END IF;

    IF v_attempts >= p_max_attempts THEN
      v_locked_until := v_now + v_window;
    ELSE
      v_locked_until := NULL;
    END IF;

    UPDATE public.auth_rate_limits
       SET attempts = v_attempts,
           last_attempt = v_now,
           locked_until = v_locked_until
     WHERE identifier = v_key;
  END IF;

  RETURN jsonb_build_object(
    'attempts', v_attempts,
    'locked', COALESCE(v_locked_until > v_now, false),
    'alreadyLocked', v_already_locked,
    'remainingSec', CASE
      WHEN COALESCE(v_locked_until, v_now) > v_now
        THEN ceil(extract(epoch FROM (v_locked_until - v_now)))::integer
      ELSE 0
    END
  );
END;
$function$
