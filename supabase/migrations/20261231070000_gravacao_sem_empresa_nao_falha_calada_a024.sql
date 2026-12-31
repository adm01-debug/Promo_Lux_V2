-- E022 (A-024), parte 2: a trava de empresa dona precisa ter como preencher.
--
-- A migration anterior (20261231063036) tornou `organization_id` NOT NULL em 9
-- tabelas de negocio. Medido em producao em 31/12: nenhuma dessas 9 tinha
-- DEFAULT em `organization_id` (o default `default_org_for_current_user()`
-- chegou so a companies/deals/workflows/scrape_jobs...), e tres gravadores nao
-- enviam a coluna:
--
--   retry-policy-advisories -> retry_policy_advisories: rotina diaria de cron,
--     roda sem usuario e sem empresa; e global por natureza (mede a fila do
--     sistema). Com a trava, passaria a falhar calada todo dia as 03:00.
--   export-scrape-job -> job_exports: grava `job.organization_id`, que e NOT
--     NULL em scrape_jobs; o `?? null` so existe como protecao de tipo. Seguro.
--   telas e hooks (bulk_imports, dashboard_layouts, lusha_dm_search_history):
--     ja enviam `organization_id` explicito.
--
-- Solucao, igual ao padrao que o proprio repo usa desde 20260422:
--   1. DEFAULT `default_org_for_current_user()` nas 8 tabelas de negocio, para
--      a tela que esquecer a coluna continuar gravando na empresa do usuario;
--   2. gatilho BEFORE INSERT que preenche pela linha-pai quando nao ha usuario
--      (service_role, cron, API publica), usando o mesmo caminho que o
--      `withOrg` do frontend ja segue;
--   3. `retry_policy_advisories` fica na empresa dona da plataforma
--      (`organizations.owner_id`), porque e medida do sistema, nao de cliente.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1) DEFAULT: a tela que esquecer a coluna grava na empresa do usuario
-- ---------------------------------------------------------------------------
ALTER TABLE public.automation_alerts        ALTER COLUMN organization_id SET DEFAULT public.default_org_for_current_user();
ALTER TABLE public.bulk_imports             ALTER COLUMN organization_id SET DEFAULT public.default_org_for_current_user();
ALTER TABLE public.dashboard_layouts        ALTER COLUMN organization_id SET DEFAULT public.default_org_for_current_user();
ALTER TABLE public.deal_predictions         ALTER COLUMN organization_id SET DEFAULT public.default_org_for_current_user();
ALTER TABLE public.job_exports              ALTER COLUMN organization_id SET DEFAULT public.default_org_for_current_user();
ALTER TABLE public.lead_scores              ALTER COLUMN organization_id SET DEFAULT public.default_org_for_current_user();
ALTER TABLE public.lusha_dm_search_history  ALTER COLUMN organization_id SET DEFAULT public.default_org_for_current_user();
ALTER TABLE public.scheduled_reports        ALTER COLUMN organization_id SET DEFAULT public.default_org_for_current_user();

-- ---------------------------------------------------------------------------
-- 2) Gatilho: preenche pela linha-pai quando nao ha usuario na sessao
-- ---------------------------------------------------------------------------
-- Cada tabela aponta para a tabela pai que ja carrega a empresa. Se a linha-pai
-- nao existir ou nao tiver empresa, o registro segue o fluxo normal e a trava
-- NOT NULL reprova em voz alta (erro 23502), nunca calada.
CREATE OR REPLACE FUNCTION public.lux_preenche_organizacao_da_linha_pai()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_org    uuid;
  v_pai_id uuid;
  v_linha  jsonb;
BEGIN
  IF NEW.organization_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- 1o: empresa do usuario logado (mesma regra do default).
  NEW.organization_id := public.default_org_for_current_user();
  IF NEW.organization_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- 2o: empresa da linha-pai (cron, service_role, API publica).
  -- Le-se a linha inteira como json para que a funcao rode em qualquer tabela,
  -- mesmo nas que nao tem o campo do pai (ex.: automation_alerts).
  v_linha := to_jsonb(NEW);
  IF TG_TABLE_NAME = 'deal_predictions' THEN
    v_pai_id := (v_linha ->> 'deal_id')::uuid;
    SELECT d.organization_id INTO v_org FROM public.deals d WHERE d.id = v_pai_id;
  ELSIF TG_TABLE_NAME = 'lead_scores' THEN
    v_pai_id := (v_linha ->> 'stakeholder_id')::uuid;
    SELECT s.organization_id INTO v_org FROM public.stakeholders s WHERE s.id = v_pai_id;
  ELSIF TG_TABLE_NAME = 'job_exports' THEN
    v_pai_id := (v_linha ->> 'job_id')::uuid;
    SELECT j.organization_id INTO v_org FROM public.scrape_jobs j WHERE j.id = v_pai_id;
  END IF;

  NEW.organization_id := v_org;
  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION public.lux_preenche_organizacao_da_linha_pai() IS
  'E022/A-024: preenche organization_id pela empresa do usuario ou pela linha-pai quando a escrita nao manda a coluna. Deixa nulo para a trava NOT NULL reprovar em voz alta.';

DROP TRIGGER IF EXISTS trg_org_do_pai ON public.deal_predictions;
CREATE TRIGGER trg_org_do_pai BEFORE INSERT ON public.deal_predictions
  FOR EACH ROW EXECUTE FUNCTION public.lux_preenche_organizacao_da_linha_pai();

DROP TRIGGER IF EXISTS trg_org_do_pai ON public.lead_scores;
CREATE TRIGGER trg_org_do_pai BEFORE INSERT ON public.lead_scores
  FOR EACH ROW EXECUTE FUNCTION public.lux_preenche_organizacao_da_linha_pai();

DROP TRIGGER IF EXISTS trg_org_do_pai ON public.job_exports;
CREATE TRIGGER trg_org_do_pai BEFORE INSERT ON public.job_exports
  FOR EACH ROW EXECUTE FUNCTION public.lux_preenche_organizacao_da_linha_pai();

-- ---------------------------------------------------------------------------
-- 3) retry_policy_advisories: NAO entra no NOT NULL de proposito
-- ---------------------------------------------------------------------------
-- A policy real de leitura em producao ja diz a regra:
--   "Advisories select scoped":
--     (organization_id IS NULL AND has_role(auth.uid(),'admin')) OR
--     (organization_id IS NOT NULL AND has_org_role(organization_id, auth.uid(),'admin'))
-- Ou seja: nulo NAO e dado orfao aqui, e o aviso de escopo GLOBAL do sistema,
-- visivel so ao admin da plataforma. `dismiss_retry_advisory` e
-- `rollback_retry_advisory` tambem ramificam por `organization_id IS NULL`
-- (global) contra `IS NOT NULL` (por cliente). Forcar uma empresa ali trocaria
-- o aviso de plataforma por aviso de cliente, e o rollback passaria a recusar
-- ("only org-scoped advisories can be rolled back").
--
-- Por isso a trava da 20261231063036 NAO inclui esta tabela: ela e excecao
-- documentada, declarada em scripts/sql/orgless-permitidas.txt.

COMMIT;
