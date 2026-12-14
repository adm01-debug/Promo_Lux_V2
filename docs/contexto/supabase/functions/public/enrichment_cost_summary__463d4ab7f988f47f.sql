CREATE OR REPLACE FUNCTION public.enrichment_cost_summary(_days integer DEFAULT 30)
 RETURNS TABLE(provider text, capability text, runs bigint, hits bigint, misses bigint, errors bigint, hit_rate numeric, cost_estimated numeric, cost_actual numeric, avg_latency_ms numeric, last_run_at timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select
    r.provider,
    r.capability,
    count(*)::bigint as runs,
    count(*) filter (where r.status = 'hit')::bigint as hits,
    count(*) filter (where r.status = 'miss')::bigint as misses,
    count(*) filter (where r.status = 'error')::bigint as errors,
    case when count(*) > 0
      then round(count(*) filter (where r.status = 'hit')::numeric * 100 / count(*), 1)
      else 0 end as hit_rate,
    coalesce(sum(r.cost_estimated), 0)::numeric as cost_estimated,
    coalesce(sum(r.cost_actual), 0)::numeric as cost_actual,
    round(avg(r.latency_ms)::numeric, 0) as avg_latency_ms,
    max(r.created_at) as last_run_at
  from public.enrichment_provider_runs r
  where r.created_at >= now() - make_interval(days => greatest(coalesce(_days, 30), 1))
  group by r.provider, r.capability
  order by sum(r.cost_estimated) desc nulls last, runs desc;
$function$
