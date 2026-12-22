CREATE OR REPLACE FUNCTION public.ab_two_proportion_test(_success_a bigint, _total_a bigint, _success_b bigint, _total_b bigint)
 RETURNS TABLE(p_value numeric, lift_pct numeric, is_significant boolean, needed_sample bigint)
 LANGUAGE plpgsql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_rate_a  numeric;
  v_rate_b  numeric;
  v_pooled  numeric;
  v_se      numeric;
  v_z       float8;
  v_p       numeric;
  v_lift    numeric;
  v_needed  bigint;
  v_delta   numeric;
BEGIN
  IF COALESCE(_total_a, 0) = 0 OR COALESCE(_total_b, 0) = 0 THEN
    RETURN QUERY SELECT NULL::numeric, NULL::numeric, false, NULL::bigint;
    RETURN;
  END IF;

  v_rate_a := _success_a::numeric / _total_a;
  v_rate_b := _success_b::numeric / _total_b;
  v_pooled := (_success_a + _success_b)::numeric / (_total_a + _total_b);
  v_delta  := v_rate_b - v_rate_a;
  v_lift   := CASE WHEN v_rate_a > 0 THEN ROUND(100.0 * v_delta / v_rate_a, 2) ELSE NULL END;

  IF v_rate_a = 0 AND v_rate_b = 0 THEN
    RETURN QUERY SELECT 1::numeric, 0::numeric, false, NULL::bigint;
    RETURN;
  END IF;

  v_se := sqrt(
    (v_pooled * (1 - v_pooled)) * (1::numeric / _total_a + 1::numeric / _total_b)
  );

  IF COALESCE(v_se, 0) = 0 THEN
    -- Separacao perfeita (0% vs 100%): z e infinito, p tende a 0.
    v_p := CASE WHEN v_delta = 0 THEN 1::numeric ELSE 0::numeric END;
  ELSE
    v_z := (v_delta / v_se)::float8;
    v_p := public.normal_two_sided_p(v_z);
  END IF;

  -- Amostra necessaria por variante para detectar o efeito observado a 80%
  -- de poder e 95% de confianca (aproximacao para proporcoes parecidas).
  v_needed := CASE
    WHEN v_delta = 0 THEN NULL
    ELSE CEIL(
      15.7 * v_pooled * (1 - v_pooled) / power(v_delta, 2)
    )::bigint
  END;

  RETURN QUERY SELECT v_p, v_lift, (v_p IS NOT NULL AND v_p <= 0.05), v_needed;
END;
$function$
