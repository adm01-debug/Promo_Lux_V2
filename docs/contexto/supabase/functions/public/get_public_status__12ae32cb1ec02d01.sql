CREATE OR REPLACE FUNCTION public.get_public_status()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with comps as (
    select
      source as component,
      count(*) filter (where created_at >= now() - interval '24 hours') as events_24h,
      count(*) filter (
        where status in ('failed','dead') and created_at >= now() - interval '24 hours'
      ) as failures_24h,
      max(created_at) as last_event_at
    from public.automation_execution_logs
    where created_at >= now() - interval '7 days'
    group by source
  ),
  ranked as (
    select
      component,
      events_24h,
      failures_24h,
      last_event_at,
      case
        when events_24h = 0 then 'unknown'
        when failures_24h = 0 then 'operational'
        when failures_24h::numeric / nullif(events_24h, 0) < 0.1 then 'degraded'
        else 'outage'
      end as state
    from comps
  )
  select jsonb_build_object(
    'generated_at', now(),
    'overall', coalesce((
      select case
        when count(*) filter (where state = 'outage') > 0 then 'outage'
        when count(*) filter (where state = 'degraded') > 0 then 'degraded'
        when count(*) = 0 then 'unknown'
        else 'operational'
      end
      from ranked
    ), 'unknown'),
    'components', coalesce((
      select jsonb_agg(jsonb_build_object(
        'component', component,
        'state', state,
        'events_24h', events_24h,
        'failures_24h', failures_24h,
        'last_event_at', last_event_at
      ) order by component)
      from ranked
    ), '[]'::jsonb),
    'incidents', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id,
        'title', i.title,
        'impact', i.impact,
        'status', i.status,
        'components', i.components,
        'body', i.body,
        'started_at', i.started_at,
        'resolved_at', i.resolved_at
      ) order by i.started_at desc)
      from (
        select *
        from public.incidents
        where deleted_at is null
          and is_public
          and started_at >= now() - interval '30 days'
        order by started_at desc
        limit 20
      ) i
    ), '[]'::jsonb)
  );
$function$
