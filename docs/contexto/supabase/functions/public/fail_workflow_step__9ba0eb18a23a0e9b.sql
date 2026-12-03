CREATE OR REPLACE FUNCTION public.fail_workflow_step(_run_id uuid, _worker_id text, _step_name text, _error text, _retry boolean DEFAULT false)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_run public.workflow_runs%rowtype;
  v_max_attempts constant integer := 3;
  v_requeue boolean;
begin
  select * into v_run
  from public.workflow_runs
  where id = _run_id
  for update;

  if not found then
    raise exception 'run % nao existe', _run_id using errcode = 'P0002';
  end if;

  if v_run.locked_by is distinct from _worker_id then
    return false;
  end if;

  insert into public.workflow_run_events (run_id, organization_id, event_type, step_name, dedupe_key, payload)
  values (_run_id, v_run.organization_id, 'step_failed', _step_name,
          format('fail:%s:%s', _step_name, v_run.attempt),
          jsonb_build_object('error', _error, 'attempt', v_run.attempt))
  on conflict do nothing;

  v_requeue := coalesce(_retry, false) and v_run.attempt < v_max_attempts;

  if v_requeue then
    update public.workflow_runs as r
       set status = 'queued',
           current_step = _step_name,
           error_message = left(coalesce(_error, ''), 1000),
           locked_by = null,
           locked_until = null,
           heartbeat_at = null
     where r.id = _run_id;
  else
    update public.workflow_runs as r
       set status = 'failed',
           current_step = null,
           error_message = left(coalesce(_error, ''), 1000),
           completed_at = now(),
           locked_by = null,
           locked_until = null
     where r.id = _run_id;

    insert into public.workflow_run_events (run_id, organization_id, event_type, dedupe_key, payload)
    values (_run_id, v_run.organization_id, 'run_failed', null,
            jsonb_build_object('step', _step_name, 'error', _error, 'attempt', v_run.attempt))
    on conflict do nothing;
  end if;

  return true;
end;
$function$
