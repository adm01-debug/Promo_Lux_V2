-- Restaura 14 gatilhos que existem nas migrations deste repositório e NÃO estão
-- em produção. A limpeza de gatilhos duplicados de 06/12 apagou junto o último
-- gatilho de várias tabelas (o próprio cabeçalho de
-- 20261205152000_gatilhos_duplicados.sql avisa que a versão cega do lote fazia
-- isso; em produção o que rodou foi a versão cega).
--
-- Medido em 2026-12-17 no retrato ao vivo do banco oficial
-- (`origin/contexto:docs/contexto/supabase/snapshot.json`, gerado 03:09 UTC)
-- contra o replay das 441 migrations do repo: 14 gatilhos no repo e ausentes em
-- produção, nenhum com equivalente rodando a mesma função na mesma tabela.
-- As funções seguem todas em produção — só os gatilhos sumiram.
--
-- O que está sem guarda em produção hoje:
--   1. prevent_user_id_change em 10 tabelas: dá para trocar o dono (`user_id`)
--      de empresa, negócio, campanha, sinal, raspagem, stakeholder e workflow
--      numa UPDATE comum — era exatamente o que esta trava proíbe.
--   2. validate_ipc_score em companies: nota IPC fora de 0..100 entra no banco
--      (não há CHECK equivalente em produção).
--   3. update_updated_at_column em profiles e auth_rate_limits: `updated_at`
--      para de ser mantido (profiles não tem gatilho nenhum em produção).
--   4. require_lost_reason_on_loss no UPDATE de deals (A-116): a trava existe só
--      no INSERT, então mover negócio para 'Perdido' por API ou automação passa
--      sem motivo de perda. A tela pede o motivo; o banco não exigia.
--
-- Idempotente: DROP IF EXISTS + CREATE em cada um. Nenhum deles muda dado
-- existente; todos valem da próxima escrita em diante.

-- 1. Dono da linha não muda (prevent_user_id_change)
DROP TRIGGER IF EXISTS trg_campaigns_prevent_uid_change ON public.campaigns;
CREATE TRIGGER trg_campaigns_prevent_uid_change
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

DROP TRIGGER IF EXISTS trg_companies_prevent_uid_change ON public.companies;
CREATE TRIGGER trg_companies_prevent_uid_change
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

DROP TRIGGER IF EXISTS trg_prevent_user_id_change_intent_signals ON public.intent_signals;
CREATE TRIGGER trg_prevent_user_id_change_intent_signals
  BEFORE UPDATE ON public.intent_signals
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

DROP TRIGGER IF EXISTS trg_prevent_user_id_change_ipc_config ON public.ipc_config;
CREATE TRIGGER trg_prevent_user_id_change_ipc_config
  BEFORE UPDATE ON public.ipc_config
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

DROP TRIGGER IF EXISTS trg_notifications_prevent_uid_change ON public.notifications;
CREATE TRIGGER trg_notifications_prevent_uid_change
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

DROP TRIGGER IF EXISTS trg_prevent_user_id_change_scrape_jobs ON public.scrape_jobs;
CREATE TRIGGER trg_prevent_user_id_change_scrape_jobs
  BEFORE UPDATE ON public.scrape_jobs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

DROP TRIGGER IF EXISTS trg_prevent_user_id_change_scrape_results ON public.scrape_results;
CREATE TRIGGER trg_prevent_user_id_change_scrape_results
  BEFORE UPDATE ON public.scrape_results
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

DROP TRIGGER IF EXISTS trg_prevent_user_id_change_stakeholders ON public.stakeholders;
CREATE TRIGGER trg_prevent_user_id_change_stakeholders
  BEFORE UPDATE ON public.stakeholders
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

DROP TRIGGER IF EXISTS trg_prevent_user_id_change_workflow_runs ON public.workflow_runs;
CREATE TRIGGER trg_prevent_user_id_change_workflow_runs
  BEFORE UPDATE ON public.workflow_runs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

DROP TRIGGER IF EXISTS trg_prevent_user_id_change_workflows ON public.workflows;
CREATE TRIGGER trg_prevent_user_id_change_workflows
  BEFORE UPDATE ON public.workflows
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

-- 2. Nota IPC entre 0 e 100
DROP TRIGGER IF EXISTS trg_companies_validate_ipc ON public.companies;
CREATE TRIGGER trg_companies_validate_ipc
  BEFORE INSERT OR UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.validate_ipc_score();

-- 3. updated_at mantido
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS tr_update_auth_rate_limits_updated_at ON public.auth_rate_limits;
CREATE TRIGGER tr_update_auth_rate_limits_updated_at
  BEFORE UPDATE ON public.auth_rate_limits
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. A-116: motivo de perda exigido também ao MOVER o negócio para 'Perdido'.
-- Nome com "b" para rodar depois de trg_deals_a_valida_transicao_etapa, como na
-- migration original (20261128230000).
DROP TRIGGER IF EXISTS trg_deals_b_exige_motivo_perda ON public.deals;
CREATE TRIGGER trg_deals_b_exige_motivo_perda
  BEFORE UPDATE OF stage_id ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.require_lost_reason_on_loss();
