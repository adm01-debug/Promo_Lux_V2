CREATE OR REPLACE FUNCTION public.capture_api_latency_snapshots(_hours integer DEFAULT 1)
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

  INSERT INTO public.api_latency_snapshots (
    organization_id, path, requests, errors, error_rate, p50_ms, p95_ms, p99_ms
  )
  SELECT
    l.organization_id,
    l.path,
    count(*)::bigint,
    count(*) FILTER (WHERE l.status_code >= 500)::bigint,
    ROUND(100.0 * count(*) FILTER (WHERE l.status_code >= 500) / NULLIF(count(*), 0), 2),
    ROUND(percentile_cont(0.5) WITHIN GROUP (ORDER BY l.duration_ms)::numeric, 0),
    ROUND(percentile_cont(0.95) WITHIN GROUP (ORDER BY l.duration_ms)::numeric, 0),
    ROUND(percentile_cont(0.99) WITHIN GROUP (ORDER BY l.duration_ms)::numeric, 0)
  FROM public.api_request_logs l
  JOIN public.organizations o ON o.id = l.organization_id
  WHERE l.created_at >= now() - make_interval(hours => GREATEST(_hours, 1))
    AND l.organization_id IS NOT NULL
  GROUP BY l.organization_id, l.path;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$
