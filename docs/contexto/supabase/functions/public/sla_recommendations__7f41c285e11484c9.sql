CREATE OR REPLACE FUNCTION public.sla_recommendations(p_hours integer DEFAULT 168)
 RETURNS TABLE(queue_kind text, recommended_sla_seconds integer, current_sla_seconds integer, breach_rate numeric, p95_seconds numeric, sample_size bigint, verdict text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_min_samples integer := 20;
  v_hours       integer := GREATEST(1, LEAST(720, COALESCE(p_hours, 168)));
BEGIN
  RETURN QUERY
  WITH stats AS (
    SELECT
      s.queue_kind,
      s.sample_size,
      s.breaches,
      s.breach_rate,
      s.p50_seconds  AS p50,
      s.p95_seconds  AS p95,
      s.p99_seconds  AS p99,
      COALESCE(d.sla_seconds, 300) AS cur_sla
    FROM public.sla_compliance_stats(v_hours) s
    LEFT JOIN public.queue_sla_defaults d USING (queue_kind)
  )
  SELECT
    s.queue_kind                                               AS queue_kind,
    -- recommended: if > 10% breach rate → loosen by 25%; if < 1% → tighten by 20%; else stay at p95
    CASE
      WHEN s.sample_size < v_min_samples
        THEN s.cur_sla
      WHEN s.breach_rate > 0.10
        THEN LEAST(86400, ROUND(GREATEST(s.p95, s.cur_sla) * 1.25)::integer)
      WHEN s.breach_rate < 0.01
        THEN GREATEST(30,  ROUND(s.p95 * 0.80)::integer)
      ELSE
        GREATEST(30, ROUND(s.p95)::integer)
    END                                                        AS recommended_sla_seconds,
    s.cur_sla                                                  AS current_sla_seconds,
    ROUND(s.breach_rate, 4)                                    AS breach_rate,
    ROUND(s.p95, 2)                                            AS p95_seconds,
    s.sample_size                                              AS sample_size,
    CASE
      WHEN s.sample_size < v_min_samples THEN 'insufficient_data'
      WHEN s.breach_rate > 0.10          THEN 'recommend_loosen'
      WHEN s.breach_rate < 0.01          THEN 'recommend_tighten'
      ELSE                                    'ok'
    END                                                        AS verdict
  FROM stats s;
END;
$function$
