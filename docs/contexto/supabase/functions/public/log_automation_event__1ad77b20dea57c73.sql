CREATE OR REPLACE FUNCTION public.log_automation_event(_organization_id uuid, _phase text, _status text, _level text DEFAULT 'info'::text, _message text DEFAULT NULL::text, _failure_reason text DEFAULT NULL::text, _error_detail text DEFAULT NULL::text, _source text DEFAULT 'system'::text, _workflow_id uuid DEFAULT NULL::uuid, _run_id uuid DEFAULT NULL::uuid, _scrape_job_id uuid DEFAULT NULL::uuid, _queue_task_id uuid DEFAULT NULL::uuid, _step_name text DEFAULT NULL::text, _step_index integer DEFAULT NULL::integer, _http_status integer DEFAULT NULL::integer, _transient boolean DEFAULT NULL::boolean, _duration_ms integer DEFAULT NULL::integer, _attempt integer DEFAULT NULL::integer, _max_attempts integer DEFAULT NULL::integer, _correlation_id uuid DEFAULT NULL::uuid, _worker_id text DEFAULT NULL::text, _metadata jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_id uuid;
BEGIN
  IF _organization_id IS NULL THEN
    RAISE EXCEPTION 'organization_id é obrigatório';
  END IF;

  -- Usuário autenticado só registra na própria organização;
  -- o worker do sistema (service_role, auth.uid() NULL) registra em qualquer uma.
  IF NOT public.chamada_de_servico()
     AND NOT public.is_org_member(_organization_id, auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado à organização' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.automation_execution_logs (
    organization_id, user_id, workflow_id, run_id, scrape_job_id, queue_task_id,
    source, step_name, step_index, phase, status, level, message,
    failure_reason, error_detail, http_status, transient, duration_ms,
    attempt, max_attempts, correlation_id, worker_id, metadata
  ) VALUES (
    _organization_id, auth.uid(), _workflow_id, _run_id, _scrape_job_id, _queue_task_id,
    COALESCE(_source, 'system'), _step_name, _step_index, _phase, _status, COALESCE(_level,'info'), _message,
    _failure_reason, _error_detail, _http_status, _transient, _duration_ms,
    _attempt, _max_attempts, _correlation_id, _worker_id, COALESCE(_metadata, '{}'::jsonb)
  ) RETURNING id INTO v_id;

  RETURN v_id;
END;
$function$
