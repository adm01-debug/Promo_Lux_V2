-- ============================================================================
-- Substituicao do Bitrix24 no fluxo Oracle v2 (dossie -> funil proprio).
--
-- Hoje a cauda do Oracle v2 termina em `oracle-push-bitrix`: cadastra o
-- decisor e abre um card num SPA do Bitrix (entityTypeId 1328 / category 284).
-- Este DDL cria o destino equivalente DENTRO do sistema, sem CRM externo:
--
--   lusha_contacts.crm_contact_id -> stakeholders.id
--   lusha_contacts.crm_card_id    -> deals.id
--
-- Nada do Bitrix e removido aqui (regra do dono: o substituto entra antes).
-- Os CHECKs novos convivem com os `lusha_contacts_bitrix_*` porque os valores
-- de `enrichment_status` do push interno sao distintos dos do push externo.
-- ============================================================================

-- 1) Destino local do contato e do card no `lusha_contacts`.
ALTER TABLE public.lusha_contacts
  ADD COLUMN IF NOT EXISTS crm_contact_id uuid REFERENCES public.stakeholders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS crm_card_id    uuid REFERENCES public.deals(id)        ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS card_stage     text;

COMMENT ON COLUMN public.lusha_contacts.crm_contact_id IS
  'Contato do funil interno (stakeholders.id) equivalente ao antigo contato do Bitrix.';
COMMENT ON COLUMN public.lusha_contacts.crm_card_id IS
  'Negocio no funil interno (deals.id) equivalente ao antigo card do Bitrix.';
COMMENT ON COLUMN public.lusha_contacts.card_stage IS
  'Nome da etapa do card no funil interno, atualizado pelo oracle-pull-crm.';

-- 2) Status do push interno. Os do Bitrix continuam validos para o passado.
ALTER TABLE public.lusha_contacts DROP CONSTRAINT IF EXISTS lusha_contacts_enrichment_status_chk;
ALTER TABLE public.lusha_contacts ADD CONSTRAINT lusha_contacts_enrichment_status_chk CHECK (
  (enrichment_status IS NULL) OR (enrichment_status = ANY (ARRAY[
    'pending','pending_enrichment','enriching','enriched','not_found','empty',
    'error','error_auth','error_rate_limit','error_other','error_bitrix',
    'same_session_dedup','duplicate','bitrix_duplicate','revealed','failed',
    'pushing_bitrix','sent_to_bitrix',
    -- substituto proprio do Bitrix
    'pushing_crm','sent_to_crm','crm_duplicate','error_crm'
  ]))
);

-- 3) Mesma garantia dos CHECKs do Bitrix: nao marca enviado sem id de volta,
--    nem trava em "enviando" sem dado de contato.
ALTER TABLE public.lusha_contacts DROP CONSTRAINT IF EXISTS lusha_contacts_crm_exige_dado;
ALTER TABLE public.lusha_contacts ADD CONSTRAINT lusha_contacts_crm_exige_dado CHECK (
  (enrichment_status IS NULL)
  OR (enrichment_status <> ALL (ARRAY['pushing_crm','sent_to_crm']))
  OR (email IS NOT NULL) OR (phone_formatted IS NOT NULL)
);

ALTER TABLE public.lusha_contacts DROP CONSTRAINT IF EXISTS lusha_contacts_crm_exige_id;
ALTER TABLE public.lusha_contacts ADD CONSTRAINT lusha_contacts_crm_exige_id CHECK (
  (enrichment_status IS NULL)
  OR (enrichment_status <> ALL (ARRAY['sent_to_crm','crm_duplicate']))
  OR (crm_contact_id IS NOT NULL)
);

-- 4) Indices de conferencia (pull e painel do dossie).
CREATE INDEX IF NOT EXISTS idx_lusha_contacts_crm_contact
  ON public.lusha_contacts (crm_contact_id) WHERE crm_contact_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_lusha_contacts_crm_card
  ON public.lusha_contacts (crm_card_id) WHERE crm_card_id IS NOT NULL;

-- 5) O contato do dossie passa a ser visivel para quem enxerga o funil.
--    `stakeholders` so tinha policy por `user_id`; o push interno cria o
--    stakeholder com o user_id de quem rodou o push, mas o card fica visivel a
--    toda a organizacao (policy `Members view deals`). Alinha os dois:
--    os membros da org enxergam, SDR+ escreve.
ALTER TABLE public.stakeholders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members view stakeholders" ON public.stakeholders;
CREATE POLICY "Members view stakeholders" ON public.stakeholders
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

DROP POLICY IF EXISTS "SDR+ insert stakeholders" ON public.stakeholders;
CREATE POLICY "SDR+ insert stakeholders" ON public.stakeholders
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'sdr'));

DROP POLICY IF EXISTS "SDR+ update stakeholders" ON public.stakeholders;
CREATE POLICY "SDR+ update stakeholders" ON public.stakeholders
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'sdr'))
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'sdr'));

-- 6) `deals`/`deal_activities` so deixavam ver a propria linha (user_id).
--    O pull interno le o card criado por outro membro da equipe; sem a policy
--    por organizacao a conferencia devolve "card nao encontrado".
DROP POLICY IF EXISTS "Members view deals" ON public.deals;
CREATE POLICY "Members view deals" ON public.deals
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

DROP POLICY IF EXISTS "Members view deal_activities" ON public.deal_activities;
CREATE POLICY "Members view deal_activities" ON public.deal_activities
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.deals d
    WHERE d.id = deal_activities.deal_id
      AND public.is_org_member(d.organization_id, auth.uid())
  ));

-- 7) Reverter (manual): dropar as 3 policies novas e recriar as anteriores,
--    depois ALTER TABLE ... DROP COLUMN crm_contact_id, crm_card_id.