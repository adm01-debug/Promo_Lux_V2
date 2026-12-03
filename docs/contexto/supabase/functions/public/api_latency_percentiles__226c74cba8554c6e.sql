CREATE OR REPLACE FUNCTION public.api_latency_percentiles(_path text DEFAULT NULL::text, _hours integer DEFAULT 24)
 RETURNS TABLE(path text, bucket timestamp with time zone, samples bigint, p50_ms numeric, p95_ms numeric, p99_ms numeric, avg_error_rate numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT s.path, date_trunc('hour',s.captured_at) AS bucket, SUM(s.requests)::BIGINT AS samples, AVG(s.p50_ms)::NUMERIC, MAX(s.p95_ms)::NUMERIC, MAX(s.p99_ms)::NUMERIC, AVG(s.error_rate)::NUMERIC FROM public.api_latency_snapshots s
  WHERE s.captured_at>=now()-(_hours||' hours')::INTERVAL AND s.organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id=auth.uid()) AND (_path IS NULL OR s.path=_path)
  GROUP BY 1,2 ORDER BY 2 DESC,1;
$function$
