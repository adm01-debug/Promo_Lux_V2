-- Mesma falha de `notify_on_enrichment` (corrigida em 20261217050000) em mais
-- dois gatilhos ATIVOS em produção: inserem numa tabela com
-- `organization_id NOT NULL DEFAULT default_org_for_current_user()` sem nomear
-- a coluna. Como o default depende de `auth.uid()`, qualquer escrita de
-- servidor (service_role, cron, API pública, motor de fluxos) grava NULL, viola
-- o NOT NULL e **derruba a transação inteira** — não é só a notificação que se
-- perde, é a escrita principal que falha.
--
-- 1. `notify_on_workflow_complete` (gatilho `trg_notify_workflow_complete` em
--    `workflow_runs`, AFTER UPDATE — presente em produção, conferido no retrato
--    de 2026-12-17 03:09 UTC): marcar execução como 'completed'/'failed' pelo
--    motor de fluxos (service_role, `auth.uid()` nulo) falhava, então
--    `finish_workflow_run` devolvia erro e a execução ficava presa em
--    'running'.
-- 2. `log_deal_stage_change` (gatilho `trg_deal_stage_change` em `deals`,
--    AFTER UPDATE — presente em produção): mover negócio de etapa por API
--    pública ou automação falhava pelo mesmo motivo.
--
-- Nos dois casos, com usuário em mais de uma organização, o registro ia para a
-- primeira organização de quem clicou, não para a dona da linha.
--
-- Correção: nomear `organization_id` com o valor da própria linha
-- (`NEW.organization_id`, NOT NULL em `workflow_runs` e em `deals`).

CREATE OR REPLACE FUNCTION public.notify_on_workflow_complete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  wf_name text;
BEGIN
  IF NEW.status IN ('completed', 'failed') AND (OLD.status IS NULL OR OLD.status NOT IN ('completed', 'failed')) THEN
    SELECT name INTO wf_name FROM public.workflows WHERE id = NEW.workflow_id;

    INSERT INTO public.notifications (organization_id, user_id, type, title, message, metadata)
    VALUES (
      NEW.organization_id,
      NEW.user_id,
      CASE WHEN NEW.status = 'completed' THEN 'system' ELSE 'signal' END,
      CASE WHEN NEW.status = 'completed' THEN 'Workflow concluído' ELSE 'Workflow falhou' END,
      'O workflow "' || COALESCE(wf_name, 'Sem nome') || '" ' ||
        CASE WHEN NEW.status = 'completed' THEN 'foi concluído com sucesso.' ELSE 'falhou: ' || COALESCE(NEW.error_message, 'erro desconhecido.') END,
      jsonb_build_object('workflow_id', NEW.workflow_id, 'run_id', NEW.id, 'status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.log_deal_stage_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE old_name text; new_name text;
BEGIN
  IF NEW.stage_id IS DISTINCT FROM OLD.stage_id THEN
    SELECT name INTO old_name FROM public.deal_stages WHERE id = OLD.stage_id;
    SELECT name INTO new_name FROM public.deal_stages WHERE id = NEW.stage_id;
    INSERT INTO public.deal_activities (organization_id, user_id, deal_id, type, title, content, metadata)
    VALUES (NEW.organization_id, NEW.user_id, NEW.id, 'stage_change', 'Estágio alterado',
      COALESCE(old_name,'?') || ' → ' || COALESCE(new_name,'?'),
      jsonb_build_object('from', OLD.stage_id, 'to', NEW.stage_id));
  END IF;
  RETURN NEW;
END $function$;

REVOKE ALL ON FUNCTION public.notify_on_workflow_complete() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.log_deal_stage_change() FROM PUBLIC, anon;
