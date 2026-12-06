-- =============================================================================
-- Reuniao da campanha: negocio ganho alimenta campaigns.meetings (item 35)
-- =============================================================================
-- PROBLEMA
--   O funil de campanha (prospects -> sent -> opened -> replied -> meetings) ja
--   e persistido por `record_campaign_event`, e a tela de conversao ja le
--   `meetings`. O que nunca aconteceu: nada incrementava `campaigns.meetings`.
--   O numero ficava parado no valor inicial para sempre, e o ROI da campanha
--   nunca refletia um negocio ganho.
--
-- DECISAO
--   Reuniao = empresa virou `cliente`. Nao e um campo novo digitado a mao: e o
--   desfecho que `recalcular_ciclo_de_vida_empresa()` ja calcula. A ponte entre
--   negocio ganho e campanha e a tabela `campaign_recipients` (quem foi
--   contatado por qual campanha), sem precisar de `deals.campaign_id`.
--
--   Regra: UMA reuniao por empresa por campanha.
--     - conta na PRIMEIRA vez que a empresa vira cliente;
--     - reabrir e ganhar de novo NAO conta duas vezes;
--     - empresa sem destinatario em campanha nao afeta nada;
--     - empresa que ja era cliente antes da campanha nao gera reuniao.
--   Idempotencia por `campaign_meetings` (unique empresa+campanha) mais o
--   `ON CONFLICT DO NOTHING`: reprocessar o estagio nao soma duas vezes.
-- =============================================================================

-- 1. Historico de reunioes ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  deal_id uuid REFERENCES public.deals(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT campaign_meetings_empresa_unica UNIQUE (company_id, campaign_id)
);

COMMENT ON TABLE public.campaign_meetings IS
  'Uma linha por empresa que virou cliente por campanha. Fonte de campaigns.meetings: garante que o ganho conta uma vez so.';

CREATE INDEX IF NOT EXISTS idx_campaign_meetings_org
  ON public.campaign_meetings(organization_id, created_at DESC);

ALTER TABLE public.campaign_meetings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Membros leem reunioes de campanha" ON public.campaign_meetings;
CREATE POLICY "Membros leem reunioes de campanha"
  ON public.campaign_meetings FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

-- Escrita so pelo service_role (trigger nao exposto e recontagem).
GRANT SELECT ON public.campaign_meetings TO authenticated;
GRANT ALL ON public.campaign_meetings TO service_role;
REVOKE INSERT, UPDATE, DELETE ON public.campaign_meetings FROM anon, authenticated;

-- 2. Registro da reuniao ------------------------------------------------------
CREATE OR REPLACE FUNCTION public.registrar_reuniao_campanha(
  p_company_id uuid,
  p_deal_id uuid DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_empresa public.companies;
  v_inseridas integer := 0;
BEGIN
  SELECT * INTO v_empresa FROM public.companies WHERE id = p_company_id;
  IF NOT FOUND OR v_empresa.deleted_at IS NOT NULL THEN
    RETURN 0;
  END IF;
  IF v_empresa.lifecycle_stage IS DISTINCT FROM 'cliente' THEN
    RETURN 0;
  END IF;

  -- Uma linha por empresa+campanha; so a primeira soma no contador.
  WITH inseridas AS (
    INSERT INTO public.campaign_meetings (organization_id, campaign_id, company_id, deal_id)
    SELECT r.organization_id, r.campaign_id, r.company_id, p_deal_id
    FROM (
      SELECT DISTINCT ON (organization_id, campaign_id)
             organization_id, campaign_id, company_id
      FROM public.campaign_recipients
      WHERE company_id = p_company_id
      ORDER BY organization_id, campaign_id, created_at
    ) r
    ON CONFLICT (company_id, campaign_id) DO NOTHING
    RETURNING campaign_id
  )
  UPDATE public.campaigns c
     SET meetings = c.meetings + 1
   WHERE c.id IN (SELECT campaign_id FROM inseridas);

  GET DIAGNOSTICS v_inseridas = ROW_COUNT;
  RETURN v_inseridas;
END;
$fn$;

COMMENT ON FUNCTION public.registrar_reuniao_campanha(uuid, uuid) IS
  'Conta uma reuniao nas campanhas que contataram a empresa, quando ela vira cliente. Idempotente por empresa+campanha.';

REVOKE ALL ON FUNCTION public.registrar_reuniao_campanha(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_reuniao_campanha(uuid, uuid) TO service_role;

-- 3. Trigger no estagio -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_reuniao_campanha()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $trg$
BEGIN
  IF NEW.lifecycle_stage = 'cliente'
     AND OLD.lifecycle_stage IS DISTINCT FROM 'cliente' THEN
    PERFORM public.registrar_reuniao_campanha(
      NEW.id,
      (SELECT d.id FROM public.deals d
        WHERE d.company_id = NEW.id
          AND d.organization_id = NEW.organization_id
          AND d.deleted_at IS NULL
          AND EXISTS (SELECT 1 FROM public.deal_stages s
                       WHERE s.id = d.stage_id AND s.type = 'won')
        ORDER BY d.closed_at DESC NULLS LAST
        LIMIT 1)
    );
  END IF;
  RETURN NEW;
END;
$trg$;

-- Funcao de gatilho nao precisa de EXECUTE de ninguem e nasce executavel por
-- PUBLIC; fechada no mesmo padrao das outras funcoes de trigger do repo.
REVOKE ALL ON FUNCTION public.trg_reuniao_campanha() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_companies_reuniao_campanha ON public.companies;
CREATE TRIGGER trg_companies_reuniao_campanha
  AFTER UPDATE OF lifecycle_stage ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_reuniao_campanha();

-- 4. Recontagem: alinha o passado com a regra nova ---------------------------
CREATE OR REPLACE FUNCTION public.recontar_reunioes_campanha(p_org_id uuid DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_empresa record;
  v_total integer := 0;
  v_passos integer := 0;
BEGIN
  FOR v_empresa IN
    SELECT id FROM public.companies
     WHERE lifecycle_stage = 'cliente'
       AND deleted_at IS NULL
       AND (p_org_id IS NULL OR organization_id = p_org_id)
  LOOP
    v_total := v_total + public.registrar_reuniao_campanha(v_empresa.id, NULL);
    v_passos := v_passos + 1;
  END LOOP;
  RETURN v_passos;
END;
$fn$;

COMMENT ON FUNCTION public.recontar_reunioes_campanha(uuid) IS
  'Repassa todas as empresas que ja sao cliente pela regra de reuniao. Idempotente; use depois de importar dados antigos.';

REVOKE ALL ON FUNCTION public.recontar_reunioes_campanha(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recontar_reunioes_campanha(uuid) TO service_role;