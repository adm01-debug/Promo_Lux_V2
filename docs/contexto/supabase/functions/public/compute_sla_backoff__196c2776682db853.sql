CREATE OR REPLACE FUNCTION public.compute_sla_backoff(p_sla_seconds integer, p_attempt integer)
 RETURNS interval
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_base INT;
  v_cap  INT;
  v_attempt INT := GREATEST(COALESCE(p_attempt, 1), 1);
  v_delay INT;
BEGIN
  IF p_sla_seconds IS NULL OR p_sla_seconds <= 60 THEN
    v_base := 2;  v_cap := 30;
  ELSIF p_sla_seconds <= 300 THEN
    v_base := 5;  v_cap := 120;
  ELSE
    v_base := 20; v_cap := 600;
  END IF;

  -- exp backoff: base * 2^(attempt-1), com teto = cap
  v_delay := LEAST(v_cap, v_base * (1 << LEAST(v_attempt - 1, 10)));
  -- jitter determinístico de +/- 20% baseado em attempt
  v_delay := v_delay + ((v_delay / 5) * ((v_attempt % 3) - 1));
  v_delay := GREATEST(v_delay, 1);
  RETURN make_interval(secs => v_delay);
END;
$function$
