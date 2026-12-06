CREATE OR REPLACE FUNCTION public.trg_scrape_job_webhook()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;
  IF NEW.status NOT IN ('completed', 'failed') THEN
    RETURN NEW;
  END IF;

  PERFORM public.enfileirar_evento_execucao(
    NEW.organization_id,
    'scrape_jobs.' || NEW.status,
    jsonb_build_object(
      'event', 'scrape_jobs.' || NEW.status,
      'timestamp', now(),
      'data', jsonb_build_object(
        'id', NEW.id,
        'name', NEW.name,
        'status', NEW.status,
        'source', NEW.source,
        'results_count', NEW.results_count,
        'error_message', NEW.error_message,
        'started_at', NEW.started_at,
        'completed_at', NEW.completed_at
      )
    )
  );
  RETURN NEW;
END $function$
