CREATE OR REPLACE FUNCTION public.prevent_workflow_run_events_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_catalog'
AS $function$
begin
  raise exception 'workflow_run_events e append-only: UPDATE nao permitido (run %)', old.run_id
    using errcode = '42501';
end;
$function$
