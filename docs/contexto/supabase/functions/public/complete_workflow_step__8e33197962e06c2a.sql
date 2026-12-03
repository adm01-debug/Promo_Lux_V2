CREATE OR REPLACE FUNCTION public.complete_workflow_step(_run_id uuid, _worker_id text, _step_name text, _payload jsonb DEFAULT '{}'::jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_run public.workflow_runs%rowtype;
  v_org uuid;
begin
  select * into v_run
  from public.workflow_runs
  where id = _run_id
  for update;

  if not found then
    raise exception 'run % nao existe', _run_id using errcode = 'P0002';
  end if;

  if v_run.locked_by is distinct from _worker_id then
    -- Lease perdido: outro worker assumiu. Nao grava nada.
    return false;
  end if;

  v_org := v_run.organization_id;

  insert into public.workflow_run_events (run_id, organization_id, event_type, step_name, dedupe_key, payload)
  values (_run_id, v_org, 'step_completed', _step_name,
          format('step:%s', _step_name), coalesce(_payload, '{}'::jsonb))
  on conflict do nothing;

  -- Avanca o passo corrente e acumula o resultado do passo no run.
  update public.workflow_runs as r
     set current_step = _step_name,
         results = coalesce(r.results, '{}'::jsonb)
                   || jsonb_build_object(_step_name, coalesce(_payload, '{}'::jsonb)),
         locked_until = now() + interval '300 seconds',
         heartbeat_at = now()
   where r.id = _run_id;

  return true;
end;
$function$
