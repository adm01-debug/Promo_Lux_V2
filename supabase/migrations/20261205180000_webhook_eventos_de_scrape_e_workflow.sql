-- Item 37 da reverificacao de 2026-12-05.
-- `scrape_jobs.completed/failed` e `workflows.completed/failed` estavam
-- declarados na UI de webhooks (src/hooks/useWebhooks.ts) mas nenhum ponto do
-- sistema os enfileirava: o usuario marcava o evento e nunca recebia chamada.
-- O unico enfileirador hoje e o gatilho `enqueue_webhook_event()`, preso a
-- `companies`/`deals`/`stakeholders` e com payload de linha inteira. Aqui os
-- eventos de execucao ganham um enfileirador de proposito (por organizacao e
-- com payload resumido, sem o dump completo do job) sem tocar nos existentes.

CREATE OR REPLACE FUNCTION public.enfileirar_evento_execucao(
  _organization_id uuid,
  _event text,
  _payload jsonb
) RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer := 0;
  wh record;
BEGIN
  IF _organization_id IS NULL OR _event IS NULL THEN
    RETURN 0;
  END IF;

  FOR wh IN
    SELECT id, user_id FROM public.webhooks
    WHERE organization_id = _organization_id
      AND active = true
      AND _event = ANY(events)
  LOOP
    INSERT INTO public.webhook_deliveries (user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
    VALUES (wh.user_id, _organization_id, wh.id, _event, _payload, 'pending', now());
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END $$;

REVOKE ALL ON FUNCTION public.enfileirar_evento_execucao(uuid, text, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enfileirar_evento_execucao(uuid, text, jsonb) TO service_role;

-- Transicao de status de coleta: so dispara quando o status muda de fato,
-- para nao repetir evento a cada atualizacao de contagem de resultados.
CREATE OR REPLACE FUNCTION public.trg_scrape_job_webhook()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
END $$;

DROP TRIGGER IF EXISTS trg_wh_scrape_jobs ON public.scrape_jobs;
CREATE TRIGGER trg_wh_scrape_jobs
  AFTER UPDATE OF status ON public.scrape_jobs
  FOR EACH ROW EXECUTE FUNCTION public.trg_scrape_job_webhook();

-- Mesma regra para execucao de workflow (tabela `workflow_runs`).
CREATE OR REPLACE FUNCTION public.trg_workflow_run_webhook()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;
  IF NEW.status NOT IN ('completed', 'failed') THEN
    RETURN NEW;
  END IF;

  PERFORM public.enfileirar_evento_execucao(
    NEW.organization_id,
    'workflows.' || NEW.status,
    jsonb_build_object(
      'event', 'workflows.' || NEW.status,
      'timestamp', now(),
      'data', jsonb_build_object(
        'id', NEW.id,
        'workflow_id', NEW.workflow_id,
        'status', NEW.status,
        'error_message', NEW.error_message,
        'started_at', NEW.started_at,
        'completed_at', NEW.completed_at
      )
    )
  );
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_wh_workflow_runs ON public.workflow_runs;
CREATE TRIGGER trg_wh_workflow_runs
  AFTER UPDATE OF status ON public.workflow_runs
  FOR EACH ROW EXECUTE FUNCTION public.trg_workflow_run_webhook();

-- Funcoes de trigger nascem com EXECUTE para PUBLIC. Diferente das anteriores,
-- estas sao novas e nao passaram pelo guarda de 20261204220000, entao fecham
-- aqui: so o dono do trigger (Postgres nao checa EXECUTE em trigger AFTER)
-- precisa delas.
REVOKE ALL ON FUNCTION public.trg_scrape_job_webhook() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_workflow_run_webhook() FROM public, anon, authenticated;
