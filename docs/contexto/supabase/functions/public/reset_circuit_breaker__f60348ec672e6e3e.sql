CREATE OR REPLACE FUNCTION public.reset_circuit_breaker(_service_name text)
 RETURNS circuit_breakers
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_row public.circuit_breakers;
BEGIN
  PERFORM public.exigir_aal2_admin();
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  IF _service_name IS NULL OR length(trim(_service_name)) = 0 THEN
    RAISE EXCEPTION 'service_name é obrigatório';
  END IF;

  UPDATE public.circuit_breakers
  SET state = 'closed',
      failure_count = 0,
      last_failure_at = NULL,
      opened_at = NULL
  WHERE service_name = _service_name
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Circuit breaker não encontrado: %', _service_name;
  END IF;

  RETURN v_row;
END;
$function$
