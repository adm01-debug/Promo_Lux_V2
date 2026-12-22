CREATE OR REPLACE FUNCTION public.notify_on_workflow_complete()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  wf_name text;
  v_type  text;
BEGIN
  IF NEW.status IN ('completed', 'failed') AND (OLD.status IS NULL OR OLD.status NOT IN ('completed', 'failed')) THEN
    v_type := CASE WHEN NEW.status = 'completed' THEN 'system' ELSE 'signal' END;
    IF NOT public.quer_notificacao(NEW.user_id, v_type) THEN
      RETURN NEW;
    END IF;

    SELECT name INTO wf_name FROM public.workflows WHERE id = NEW.workflow_id;

    INSERT INTO public.notifications (organization_id, user_id, type, title, message, metadata)
    VALUES (
      NEW.organization_id,
      NEW.user_id,
      v_type,
      CASE WHEN NEW.status = 'completed' THEN 'Workflow concluído' ELSE 'Workflow falhou' END,
      'O workflow "' || COALESCE(wf_name, 'Sem nome') || '" ' ||
        CASE WHEN NEW.status = 'completed' THEN 'foi concluído com sucesso.' ELSE 'falhou: ' || COALESCE(NEW.error_message, 'erro desconhecido.') END,
      jsonb_build_object('workflow_id', NEW.workflow_id, 'run_id', NEW.id, 'status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$function$
