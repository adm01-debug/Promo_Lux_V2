CREATE OR REPLACE FUNCTION public.prune_pg_net_health_snapshots(retention_days integer DEFAULT 90)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  deleted_count integer;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();
  DELETE FROM public.pg_net_health_snapshots
  WHERE created_at < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$function$
