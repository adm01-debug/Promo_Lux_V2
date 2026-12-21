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

-- 5) Conferencia das policies que o pull interno depende.
--    `stakeholders` e `deals` ja sao lidos por membro da organizacao desde
--    `20260422204526` (e `stakeholders` ainda esconde os excluidos desde
--    `20261202062000`). Recriar a policy aqui sem o `deleted_at IS NULL`
--    devolveria a lixeira para a listagem, entao esta migration NAO mexe em
--    RLS: ela so confere que o contrato existe. Falhou a conferencia, o
--    `oracle-pull-crm` devolveria "card nao encontrado" e a migration precisa
--    ser revista antes de rodar.
DO $$
DECLARE
  faltando text[] := ARRAY[]::text[];
BEGIN
  IF NOT (EXISTS (
    SELECT 1 FROM pg_policies
     WHERE schemaname = 'public' AND tablename = 'stakeholders'
       AND policyname = 'Members view stakeholders' AND cmd = 'SELECT'
  )) THEN
    faltando := faltando || 'stakeholders SELECT por membro';
  END IF;

  IF NOT (EXISTS (
    SELECT 1 FROM pg_policies
     WHERE schemaname = 'public' AND tablename = 'deals'
       AND policyname = 'Members view deals' AND cmd = 'SELECT'
  )) THEN
    faltando := faltando || 'deals SELECT por membro';
  END IF;

  IF NOT (EXISTS (
    SELECT 1 FROM pg_policies
     WHERE schemaname = 'public' AND tablename = 'deal_activities'
       AND policyname = 'Members view deal_activities' AND cmd = 'SELECT'
  )) THEN
    faltando := faltando || 'deal_activities SELECT pela organizacao do negocio';
  END IF;

  IF array_length(faltando, 1) > 0 THEN
    RAISE EXCEPTION 'Policies esperadas pelo funil proprio nao encontradas: %', array_to_string(faltando, '; ');
  END IF;
END
$$;

-- 6) Reverter (manual): soltar o CHECK `lusha_contacts_crm_exige_dado`,
--    `lusha_contacts_crm_exige_id` e os indices idx_lusha_contacts_crm_*,
--    depois ALTER TABLE public.lusha_contacts DROP COLUMN crm_contact_id, crm_card_id.