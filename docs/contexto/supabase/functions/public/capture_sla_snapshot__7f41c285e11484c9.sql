CREATE OR REPLACE FUNCTION public.capture_sla_snapshot(p_hours integer DEFAULT 24)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE inserted INTEGER := 0;
BEGIN
  INSERT INTO public.sla_snapshots (queue_kind, window_hours, sample_size, with_sla, breaches, breach_rate, p50_seconds, p95_seconds, p99_seconds, sla_p50, sla_p95)
  SELECT s.queue_kind, p_hours, s.sample_size, s.with_sla, s.breaches, s.breach_rate, s.p50_seconds, s.p95_seconds, s.p99_seconds, s.sla_p50, s.sla_p95
  FROM public.sla_compliance_stats(p_hours) s;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END;
$function$
