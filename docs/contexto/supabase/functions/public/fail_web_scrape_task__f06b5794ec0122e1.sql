CREATE OR REPLACE FUNCTION public.fail_web_scrape_task(_id uuid, _error text, _transient boolean DEFAULT true, _failure_reason text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_task public.web_scrape_queue; v_delay INTEGER;
BEGIN
  IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'Somente o worker do sistema pode falhar tarefas'; END IF;
  SELECT * INTO v_task FROM public.web_scrape_queue WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Tarefa não encontrada'; END IF;
  IF NOT _transient OR v_task.attempts >= v_task.max_attempts THEN
    INSERT INTO public.web_scrape_dead_letter (organization_id, user_id, original_task_id, url, payload, attempts, last_error, failure_reason, trace_id)
    VALUES (v_task.organization_id, v_task.user_id, v_task.id, v_task.url, jsonb_build_object('formats', v_task.formats, 'extract_schema', v_task.extract_schema, 'wait_for_ms', v_task.wait_for_ms, 'max_bytes', v_task.max_bytes), v_task.attempts, _error, _failure_reason, v_task.trace_id);
    UPDATE public.web_scrape_queue SET status = 'dead', locked_at = NULL, locked_by = NULL, last_error = _error, updated_at = now() WHERE id = _id;
    RETURN 'dead';
  END IF;
  v_delay := LEAST(30 * (3 ^ GREATEST(v_task.attempts - 1, 0)), 3600)::INTEGER;
  UPDATE public.web_scrape_queue SET status = 'queued', locked_at = NULL, locked_by = NULL, last_error = _error, next_run_at = now() + make_interval(secs => v_delay), updated_at = now() WHERE id = _id;
  RETURN 'retrying';
END;
$function$
