CREATE OR REPLACE FUNCTION public.cron_http_resumo(p_horas integer DEFAULT 24)
 RETURNS TABLE(jobname text, chamadas bigint, falhas bigint, timeouts bigint, ultimo_status integer, ultimo_erro text, ultima_chamada timestamp with time zone, ultima_falha timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  -- 1 h a 7 dias: acima disso não há dado (o arquivo poda em 7 dias).
  v_horas integer := least(greatest(coalesce(p_horas, 24), 1), 168);
  v_desde timestamptz;
BEGIN
  PERFORM public.assert_service_or_platform_admin();
  v_desde := now() - make_interval(hours => v_horas);

  RETURN QUERY
  WITH janela AS (
    SELECT a.jobname,
           a.status_code,
           a.timed_out,
           a.error_msg,
           a.response_created,
           (a.status_code IS NULL OR a.status_code >= 400 OR a.timed_out) AS falhou
      FROM public.cron_http_archive a
     WHERE a.response_created >= v_desde
  )
  SELECT COALESCE(j.jobname, '(sem rotina)')::text,
         COUNT(*)::bigint,
         COUNT(*) FILTER (WHERE j.falhou)::bigint,
         COUNT(*) FILTER (WHERE j.timed_out)::bigint,
         (ARRAY_AGG(j.status_code ORDER BY j.response_created DESC))[1],
         (ARRAY_AGG(j.error_msg ORDER BY j.response_created DESC)
            FILTER (WHERE j.error_msg IS NOT NULL))[1],
         MAX(j.response_created),
         MAX(j.response_created) FILTER (WHERE j.falhou)
    FROM janela j
   GROUP BY COALESCE(j.jobname, '(sem rotina)')
   ORDER BY COUNT(*) FILTER (WHERE j.falhou) DESC, COUNT(*) DESC;
END;
$function$
