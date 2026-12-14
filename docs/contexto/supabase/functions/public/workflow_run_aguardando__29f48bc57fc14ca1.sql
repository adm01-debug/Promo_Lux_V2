CREATE OR REPLACE FUNCTION public.workflow_run_aguardando(_run_id uuid)
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select r.waiting_until
    from public.workflow_runs r
   where r.id = _run_id
     and auth.uid() is not null
     and public.is_org_member(r.organization_id, auth.uid());
$function$
