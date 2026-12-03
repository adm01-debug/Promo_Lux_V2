CREATE OR REPLACE FUNCTION public.pg_net_health(_window_hours integer DEFAULT 24)
 RETURNS TABLE(total_requests bigint, error_count bigint, error_rate_pct numeric, p95_latency_ms numeric, backlog_pending bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'net', 'pg_catalog'
AS $function$
DECLARE
  v_total BIGINT := 0; v_errors BIGINT := 0; v_p95 NUMERIC := NULL; v_backlog BIGINT := 0;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  BEGIN
    EXECUTE format($q$SELECT count(*), count(*) FILTER (WHERE status_code IS NULL OR status_code >= 500), NULL FROM net._http_response WHERE created >= now() - ($1 || ' hours')::interval$q$) INTO v_total, v_errors, v_p95 USING _window_hours;
  EXCEPTION WHEN OTHERS THEN v_total := 0; v_errors := 0; v_p95 := NULL; END;
  BEGIN EXECUTE 'SELECT count(*) FROM net.http_request_queue' INTO v_backlog; EXCEPTION WHEN OTHERS THEN v_backlog := 0; END;
  RETURN QUERY SELECT v_total, v_errors, CASE WHEN v_total > 0 THEN ROUND(100.0 * v_errors / v_total, 2) ELSE 0::numeric END, v_p95, v_backlog;
END;
$function$
