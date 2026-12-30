-- E034: `notifications.type` passa a aceitar 'automation'. O workflow-engine grava
-- esse tipo ao terminar, falhar ou no passo de notificacao, e a regra antiga
-- recusava o insert: o aviso de automacao nunca chegava ao sino.
--
-- Rollback: recriar a regra sem 'automation' (apagando antes as linhas desse tipo).

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('system', 'signal', 'scrape', 'enrichment', 'discovery', 'task_due', 'automation'))
  NOT VALID;

-- Linha antiga fora da lista (regra removida a mao) nao trava as migrations.
DO $$
BEGIN
  ALTER TABLE public.notifications VALIDATE CONSTRAINT notifications_type_check;
EXCEPTION WHEN check_violation THEN
  RAISE WARNING 'E034: ha notificacoes com tipo fora da lista; regra vale so para as novas';
END
$$;
