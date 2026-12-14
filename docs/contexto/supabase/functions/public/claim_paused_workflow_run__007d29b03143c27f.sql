CREATE OR REPLACE FUNCTION public.claim_paused_workflow_run(_worker_id text)
 RETURNS TABLE(run_id uuid, workflow_id uuid, organization_id uuid, user_id uuid, paused_step_index integer, remaining_steps jsonb, paused_company_ids jsonb, paused_condition_false boolean, paused_variables jsonb, results jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  return query
  with alvo as (
    select r.id
      from public.workflow_runs r
     where r.status = 'paused'
       and r.waiting_until is not null
       and r.waiting_until <= now()
       and r.remaining_steps is not null
       and jsonb_array_length(r.remaining_steps) > 0
     order by r.waiting_until
     limit 1
       for update skip locked
  )
  update public.workflow_runs r
     set status = 'running',
         current_step = 'acoes',
         waiting_until = null,
         locked_by = _worker_id,
         locked_until = now() + interval '5 minutes',
         heartbeat_at = now(),
         attempt = coalesce(r.attempt, 0) + 1
    from alvo
   where r.id = alvo.id
  returning r.id, r.workflow_id, r.organization_id, r.user_id,
            r.paused_step_index, r.remaining_steps, r.paused_company_ids,
            r.paused_condition_false, r.paused_variables, r.results;
end;
$function$
