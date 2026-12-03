CREATE OR REPLACE FUNCTION public.claim_workflow_run(_worker_id text, _lease_seconds integer DEFAULT 300, _workflow_id uuid DEFAULT NULL::uuid, _run_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(run_id uuid, workflow_id uuid, organization_id uuid, current_step text, attempt integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_run public.workflow_runs%rowtype;
  v_lease interval;
begin
  if _worker_id is null or length(trim(_worker_id)) = 0 then
    raise exception 'worker_id obrigatorio' using errcode = '22023';
  end if;
  v_lease := make_interval(secs => greatest(coalesce(_lease_seconds, 300), 30));

  select * into v_run
  from public.workflow_runs r
  where (
      r.status in ('pending','queued')
      or (r.status = 'running' and (r.locked_until is null or r.locked_until < now()))
    )
    and (_run_id is null or r.id = _run_id)
    and (_workflow_id is null or r.workflow_id = _workflow_id)
  order by r.created_at
  for update skip locked
  limit 1;

  if not found then
    return;
  end if;

  update public.workflow_runs as r
     set status = 'running',
         locked_by = _worker_id,
         locked_until = now() + v_lease,
         heartbeat_at = now(),
         attempt = r.attempt + 1,
         started_at = coalesce(r.started_at, now())
   where r.id = v_run.id
   returning * into v_run;

  insert into public.workflow_run_events (run_id, organization_id, event_type, dedupe_key, payload)
  values (
    v_run.id, v_run.organization_id, 'run_claimed',
    format('claim:%s:%s', _worker_id, v_run.attempt),
    jsonb_build_object('worker_id', _worker_id, 'attempt', v_run.attempt, 'lease_seconds', _lease_seconds)
  )
  on conflict do nothing;

  return query select v_run.id, v_run.workflow_id, v_run.organization_id, v_run.current_step, v_run.attempt;
end;
$function$
