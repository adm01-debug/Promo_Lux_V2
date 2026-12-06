CREATE OR REPLACE FUNCTION public.prune_rate_limit_windows(retention_days integer DEFAULT 7)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  total int := 0;
  n int;
BEGIN
  DELETE FROM public.auth_rate_limits
  WHERE last_attempt < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS n = ROW_COUNT; total := total + n;

  DELETE FROM public.api_rate_limits
  WHERE window_start < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS n = ROW_COUNT; total := total + n;

  DELETE FROM public.api_org_rate_limits
  WHERE window_start < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS n = ROW_COUNT; total := total + n;

  DELETE FROM public.oracle_rate_limits
  WHERE window_start < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS n = ROW_COUNT; total := total + n;

  RETURN total;
END;
$function$
