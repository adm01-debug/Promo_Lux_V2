CREATE OR REPLACE FUNCTION public.heartbeat_workflow_run(_run_id uuid, _worker_id text, _lease_seconds integer DEFAULT 300)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_updated integer;
begin
  update public.workflow_runs as r
     set locked_until = now() + make_interval(secs => greatest(coalesce(_lease_seconds, 300), 30)),
         heartbeat_at = now()
   where r.id = _run_id
     and r.locked_by = _worker_id
     and r.status = 'running';

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$function$
