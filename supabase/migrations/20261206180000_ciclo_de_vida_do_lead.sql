-- =============================================================================
-- Ciclo de vida do lead: MQL -> SQL -> Oportunidade -> Cliente -> Churn
-- (item 29 do mapa de reverificacao)
-- =============================================================================
-- PROBLEMA
--   A empresa tinha um unico sinal de qualificacao (`ipc_score`, corte em
--   `ipc_qualified_threshold()`), usado so para CONTAR "qualifiedCompanies" na
--   tela. Nao existia estagio de ciclo de vida: nao dava para saber se a empresa
--   ja respondeu, se virou conversa de vendas, se fechou ou se perdeu.
--
-- DECISAO
--   O estagio e DERIVADO dos fatos que o sistema ja grava — score, resposta de
--   campanha e resultado do negocio — em vez de virar um campo que alguem
--   precisa lembrar de mudar. Assim ele se mantem correto sozinho e nao vira
--   mais um campo em branco na tela.
--
--   Regras (a mais avancada vence):
--     churn         negocio `lost`, ou destinatario que pediu descadastro;
--     cliente       negocio em estagio `won`;
--     oportunidade  existe negocio aberto para a empresa;
--     sql           algum destinatario respondeu (replied_at);
--     mql           ipc_score >= ipc_qualified_threshold();
--     lead          o resto.
--
--   `lead -> mql` e automatico: a empresa entra como `lead` e sobe quando o
--   score passa do corte. Nunca desce por score (um lead qualificado que
--   respondeu continua SQL mesmo se o score cair).
-- =============================================================================

-- 1. Colunas -----------------------------------------------------------------
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS lifecycle_stage text,
  ADD COLUMN IF NOT EXISTS lifecycle_changed_at timestamptz;

ALTER TABLE public.companies
  DROP CONSTRAINT IF EXISTS companies_lifecycle_stage_check;
ALTER TABLE public.companies
  ADD CONSTRAINT companies_lifecycle_stage_check
  CHECK (lifecycle_stage IN ('lead','mql','sql','oportunidade','cliente','churn'));

COMMENT ON COLUMN public.companies.lifecycle_stage IS
  'Estagio de ciclo de vida derivado (lead/mql/sql/oportunidade/cliente/churn). Mantido por recalcular_ciclo_de_vida_empresa().';
COMMENT ON COLUMN public.companies.lifecycle_changed_at IS
  'Ultima vez que o estagio mudou de valor.';

CREATE INDEX IF NOT EXISTS idx_companies_lifecycle_stage
  ON public.companies(organization_id, lifecycle_stage)
  WHERE deleted_at IS NULL;

-- 2. Historico de transicoes ------------------------------------------------
CREATE TABLE IF NOT EXISTS public.company_lifecycle_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  from_stage text,
  to_stage text NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT company_lifecycle_history_to_check
    CHECK (to_stage IN ('lead','mql','sql','oportunidade','cliente','churn'))
);

COMMENT ON TABLE public.company_lifecycle_history IS
  'Uma linha por mudanca de estagio de ciclo de vida da empresa. Serve de funil e de trilha de auditoria.';

CREATE INDEX IF NOT EXISTS idx_lifecycle_history_empresa
  ON public.company_lifecycle_history(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lifecycle_history_org
  ON public.company_lifecycle_history(organization_id, created_at DESC);

ALTER TABLE public.company_lifecycle_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Membros leem historico de ciclo de vida" ON public.company_lifecycle_history;
CREATE POLICY "Membros leem historico de ciclo de vida"
  ON public.company_lifecycle_history FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

-- Escrita so pelo trigger (SECURITY DEFINER) e pelo service_role: nao ha policy
-- de INSERT para `authenticated`, entao um usuario nao forja historico.
GRANT SELECT ON public.company_lifecycle_history TO authenticated;
GRANT ALL ON public.company_lifecycle_history TO service_role;

-- 3. Calculo -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.calcular_ciclo_de_vida_empresa(p_company_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stage text;
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.campaign_recipients r
     WHERE r.company_id = p_company_id AND r.unsubscribed_at IS NOT NULL
  ) OR EXISTS (
    SELECT 1
      FROM public.deals d
      JOIN public.deal_stages s ON s.id = d.stage_id
     WHERE d.company_id = p_company_id
       AND d.deleted_at IS NULL
       AND s.type = 'lost'
  ) THEN
    RETURN 'churn';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.deals d
      JOIN public.deal_stages s ON s.id = d.stage_id
     WHERE d.company_id = p_company_id
       AND d.deleted_at IS NULL
       AND s.type = 'won'
  ) THEN
    RETURN 'cliente';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.deals d
      LEFT JOIN public.deal_stages s ON s.id = d.stage_id
     WHERE d.company_id = p_company_id
       AND d.deleted_at IS NULL
       AND (s.type IS NULL OR s.type = 'open')
  ) THEN
    RETURN 'oportunidade';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.campaign_recipients r
     WHERE r.company_id = p_company_id AND r.replied_at IS NOT NULL
  ) THEN
    RETURN 'sql';
  END IF;

  SELECT CASE WHEN c.ipc_score >= public.ipc_qualified_threshold() THEN 'mql' ELSE 'lead' END
    INTO v_stage
    FROM public.companies c
   WHERE c.id = p_company_id;

  RETURN COALESCE(v_stage, 'lead');
END $$;

COMMENT ON FUNCTION public.calcular_ciclo_de_vida_empresa(uuid) IS
  'Deriva o estagio de ciclo de vida a partir de score, resposta de campanha e resultado dos negocios (item 29).';

-- 4. Recalculo + gravacao ----------------------------------------------------
CREATE OR REPLACE FUNCTION public.recalcular_ciclo_de_vida_empresa(p_company_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_novo text;
  v_antigo text;
  v_org uuid;
BEGIN
  SELECT c.lifecycle_stage, c.organization_id
    INTO v_antigo, v_org
    FROM public.companies c
   WHERE c.id = p_company_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_novo := public.calcular_ciclo_de_vida_empresa(p_company_id);
  IF v_novo IS NOT DISTINCT FROM v_antigo THEN
    RETURN v_novo;
  END IF;

  UPDATE public.companies
     SET lifecycle_stage = v_novo,
         lifecycle_changed_at = now()
   WHERE id = p_company_id;

  INSERT INTO public.company_lifecycle_history (organization_id, company_id, from_stage, to_stage)
  VALUES (v_org, p_company_id, v_antigo, v_novo);

  RETURN v_novo;
END $$;

COMMENT ON FUNCTION public.recalcular_ciclo_de_vida_empresa(uuid) IS
  'Recalcula o estagio e, se mudou, grava a transicao no historico.';

-- 5. Gatilhos ----------------------------------------------------------------
-- Empresa: score virou MQL, o estagio entra em dia. Nao sobe nada que nao seja
-- derivavel — se a empresa ja esta em SQL, o recalculo devolve SQL e nada muda.
-- BEFORE INSERT: a empresa ainda nao existe no banco, entao o calculo geral nao a
-- enxerga (devolveria `lead` mesmo com score 90). Aqui o estagio e decidido com
-- o que ja esta na linha nova; nada de resposta/negocio existe para uma empresa
-- recem-criada, entao so o score importa.
CREATE OR REPLACE FUNCTION public.trg_companies_ciclo_de_vida()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.lifecycle_stage IS NULL THEN
    NEW.lifecycle_stage := CASE
      WHEN COALESCE(NEW.ipc_score, 0) >= public.ipc_qualified_threshold() THEN 'mql'
      ELSE 'lead'
    END;
  END IF;
  NEW.lifecycle_changed_at := COALESCE(NEW.lifecycle_changed_at, now());
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_companies_ciclo_de_vida_default ON public.companies;
CREATE TRIGGER trg_companies_ciclo_de_vida_default
  BEFORE INSERT ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.trg_companies_ciclo_de_vida();

CREATE OR REPLACE FUNCTION public.trg_companies_score_ciclo_de_vida()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Depois do UPDATE: o recalculo precisa enxergar o score novo.
  PERFORM public.recalcular_ciclo_de_vida_empresa(NEW.id);
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS trg_companies_score_ciclo_de_vida ON public.companies;
CREATE TRIGGER trg_companies_score_ciclo_de_vida
  AFTER UPDATE OF ipc_score ON public.companies
  FOR EACH ROW
  WHEN (OLD.ipc_score IS DISTINCT FROM NEW.ipc_score)
  EXECUTE FUNCTION public.trg_companies_score_ciclo_de_vida();

-- Destinatario de campanha: resposta sobe para SQL, descadastro desce para churn.
CREATE OR REPLACE FUNCTION public.trg_recipient_ciclo_de_vida()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.company_id IS NOT NULL THEN
    PERFORM public.recalcular_ciclo_de_vida_empresa(NEW.company_id);
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS trg_recipient_ciclo_de_vida ON public.campaign_recipients;
CREATE TRIGGER trg_recipient_ciclo_de_vida
  AFTER UPDATE OF replied_at, unsubscribed_at ON public.campaign_recipients
  FOR EACH ROW
  WHEN (OLD.replied_at IS DISTINCT FROM NEW.replied_at
     OR OLD.unsubscribed_at IS DISTINCT FROM NEW.unsubscribed_at)
  EXECUTE FUNCTION public.trg_recipient_ciclo_de_vida();

-- Negocio: ganho, perdido, reaberto ou troca de etapa mudam o estagio da empresa.
CREATE OR REPLACE FUNCTION public.trg_deal_ciclo_de_vida()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.company_id IS NOT NULL THEN
      PERFORM public.recalcular_ciclo_de_vida_empresa(OLD.company_id);
    END IF;
    RETURN NULL;
  END IF;

  IF NEW.company_id IS NOT NULL THEN
    PERFORM public.recalcular_ciclo_de_vida_empresa(NEW.company_id);
  END IF;
  -- Negocio movido de empresa: a antiga tambem precisa ser recalculada.
  IF TG_OP = 'UPDATE' AND OLD.company_id IS DISTINCT FROM NEW.company_id
     AND OLD.company_id IS NOT NULL THEN
    PERFORM public.recalcular_ciclo_de_vida_empresa(OLD.company_id);
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS trg_deal_ciclo_de_vida ON public.deals;
CREATE TRIGGER trg_deal_ciclo_de_vida
  AFTER INSERT OR UPDATE OF stage_id, company_id, deleted_at OR DELETE ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.trg_deal_ciclo_de_vida();

-- 6. Grants ------------------------------------------------------------------
-- O calculo le dados de varias tabelas: nao pode ficar na mao de um usuario que
-- nao enxerga o resto. Chamam so o trigger (SECURITY DEFINER) e o service_role.
REVOKE ALL ON FUNCTION public.calcular_ciclo_de_vida_empresa(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.recalcular_ciclo_de_vida_empresa(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.trg_companies_ciclo_de_vida() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.trg_companies_score_ciclo_de_vida() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.trg_recipient_ciclo_de_vida() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.trg_deal_ciclo_de_vida() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.calcular_ciclo_de_vida_empresa(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.recalcular_ciclo_de_vida_empresa(uuid) TO service_role;

-- 7. Carga inicial -----------------------------------------------------------
-- Empresas que ja existem recebem o estagio agora. Uma linha de historico por
-- empresa (from_stage NULL) para o funil comecar com numero real.
CREATE OR REPLACE FUNCTION public.recalcular_ciclo_de_vida_todas(p_org_id uuid DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_n integer := 0;
BEGIN
  FOR v_id IN
    SELECT id FROM public.companies
     WHERE deleted_at IS NULL
       AND (p_org_id IS NULL OR organization_id = p_org_id)
  LOOP
    PERFORM public.recalcular_ciclo_de_vida_empresa(v_id);
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END $$;

REVOKE ALL ON FUNCTION public.recalcular_ciclo_de_vida_todas(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recalcular_ciclo_de_vida_todas(uuid) TO service_role;

DO $$
DECLARE
  v_n integer;
BEGIN
  SELECT count(*) INTO v_n FROM public.companies WHERE deleted_at IS NULL;
  RAISE NOTICE 'ciclo de vida: recalculando % empresas', v_n;
END $$;
