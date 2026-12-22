CREATE OR REPLACE FUNCTION public.prune_api_latency_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  WITH del AS (
    DELETE FROM public.api_latency_snapshots
    WHERE captured_at < now() - interval '30 days'
    RETURNING 1
  )
  SELECT count(*) INTO v_count FROM del;
  RETURN v_count;
END;
$function$
