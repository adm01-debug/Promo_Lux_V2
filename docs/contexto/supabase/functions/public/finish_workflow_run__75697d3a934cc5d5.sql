CREATE OR REPLACE FUNCTION public.finish_workflow_run(_run_id uuid, _worker_id text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_updated integer;
  v_org uuid;
begin
  select organization_id into v_org from public.workflow_runs where id = _run_id;
  if not found then
    raise exception 'run % nao existe', _run_id using errcode = 'P0002';
  end if;

  update public.workflow_runs as r
     set status = 'completed',
         current_step = null,
         completed_at = now(),
         locked_by = null,
         locked_until = null
   where r.id = _run_id
     and r.locked_by = _worker_id
     and r.status = 'running';

  get diagnostics v_updated = row_count;
  if v_updated = 0 then
    return false;
  end if;

  insert into public.workflow_run_events (run_id, organization_id, event_type, dedupe_key, payload)
  values (_run_id, v_org, 'run_completed', null, jsonb_build_object('worker_id', _worker_id))
  on conflict do nothing;

  return true;
end;
$function$
