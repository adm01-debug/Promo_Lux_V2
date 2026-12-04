CREATE OR REPLACE FUNCTION public.check_auth_rate_limit_distinct_ips(p_identifier text, p_caller_ip text, p_max_identifiers integer DEFAULT 10)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_ip text := left(btrim(coalesce(p_caller_ip, '')), 64);
  v_window interval := make_interval(mins => 15);
  v_distintos integer;
BEGIN
  -- Sem IP confiável não há o que contar: a própria edge usa "unknown" quando
  -- o header não vem. Devolver liberado é o mesmo comportamento fail-open do
  -- caminho antigo; o teto por identificador continua valendo.
  IF v_ip = '' OR v_ip = 'unknown' THEN
    RETURN jsonb_build_object('distinct', 0, 'exceeded', false);
  END IF;

  SELECT count(*)::integer
    INTO v_distintos
    FROM public.auth_rate_limits
   WHERE identifier LIKE '%|' || v_ip
     AND last_attempt > now() - v_window;

  RETURN jsonb_build_object(
    'distinct', v_distintos,
    'exceeded', v_distintos >= greatest(coalesce(p_max_identifiers, 10), 1)
  );
END;
$function$
