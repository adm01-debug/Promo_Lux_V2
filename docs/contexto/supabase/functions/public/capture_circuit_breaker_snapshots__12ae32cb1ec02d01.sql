CREATE OR REPLACE FUNCTION public.capture_circuit_breaker_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_count integer;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  INSERT INTO public.circuit_breaker_snapshots (service_name, state, failure_count, threshold, opened_at, last_failure_at)
  SELECT service_name, state, COALESCE(failure_count, 0), COALESCE(threshold, 5), opened_at, last_failure_at FROM public.circuit_breakers;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$
