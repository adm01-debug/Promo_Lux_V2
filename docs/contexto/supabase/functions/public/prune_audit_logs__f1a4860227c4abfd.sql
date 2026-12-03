CREATE OR REPLACE FUNCTION public.prune_audit_logs(retention_days integer DEFAULT 1827)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE deleted_count int;
BEGIN
  DELETE FROM public.audit_logs WHERE created_at < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$function$
