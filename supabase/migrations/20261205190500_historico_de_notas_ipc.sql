-- Etapa 098 (achado G28-1): historico de notas de IPC.
--
-- O recalculo em massa ja existe (acao `recalculate-scores`), mas nao deixava
-- rastro: o comentario da propria etapa dizia "as notas recalculadas ficam (nao
-- ha historico)". Sem historico nao se responde "por que a nota desta empresa
-- mudou de 42 para 71", nem se desfaz um recalculo ruim.
--
-- Uma linha por mudanca de nota. So' leitura para quem e' membro da organizacao;
-- escrita so' pela service_role (o motor e os jobs), porque nota de empresa nao
-- pode ser forjada pelo cliente.

CREATE TABLE IF NOT EXISTS public.company_score_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  score_anterior integer,
  score_novo integer NOT NULL,
  origem text NOT NULL DEFAULT 'recalculo',
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.company_score_history IS
  'Etapa 098: uma linha por mudanca de ipc_score, para auditar e desfazer recalculo.';
COMMENT ON COLUMN public.company_score_history.origem IS
  'recalculo (acao recalculate-scores), workflow (run do motor) ou manual.';

CREATE INDEX IF NOT EXISTS idx_company_score_history_company
  ON public.company_score_history (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_company_score_history_org
  ON public.company_score_history (organization_id, created_at DESC);

ALTER TABLE public.company_score_history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.company_score_history FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.company_score_history TO authenticated;
GRANT ALL ON TABLE public.company_score_history TO service_role;

DROP POLICY IF EXISTS "Membros veem historico de nota da propria org" ON public.company_score_history;
CREATE POLICY "Membros veem historico de nota da propria org" ON public.company_score_history
  FOR SELECT TO authenticated
  USING (
    organization_id IS NOT NULL
    -- `viewer` e o papel minimo do enum app_role (admin, sdr, viewer).
    -- `member` nao existe no tipo: passava no teste estatico e quebrava o
    -- CREATE POLICY com SQLSTATE 22P02, derrubando a migration inteira.
    AND public.has_org_role(organization_id, auth.uid(), 'viewer')
  );

DROP POLICY IF EXISTS "Service role grava historico de nota" ON public.company_score_history;
CREATE POLICY "Service role grava historico de nota" ON public.company_score_history
  FOR INSERT TO service_role
  WITH CHECK (true);