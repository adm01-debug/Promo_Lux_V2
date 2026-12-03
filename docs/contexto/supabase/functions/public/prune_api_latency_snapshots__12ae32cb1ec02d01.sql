CREATE OR REPLACE FUNCTION public.prune_api_latency_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_count integer := 0;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Acesso negado: requer papel de administrador';
  END IF;
  WITH del AS (DELETE FROM public.api_latency_snapshots WHERE captured_at < now() - interval '30 days' RETURNING 1)
  SELECT count(*) INTO v_count FROM del;
  RETURN v_count;
END;
$function$
