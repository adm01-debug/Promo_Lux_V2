CREATE OR REPLACE FUNCTION public.prune_client_error_reports(p_dias integer DEFAULT 90)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_removidos integer;
BEGIN
  DELETE FROM public.client_error_reports
   WHERE ocorrido_em < now() - make_interval(days => greatest(coalesce(p_dias, 90), 1));
  GET DIAGNOSTICS v_removidos = ROW_COUNT;
  RETURN v_removidos;
END;
$function$
