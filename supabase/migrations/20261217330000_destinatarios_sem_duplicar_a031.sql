-- A-031: campanha volta a montar a lista de destinatarios.
--
-- Causa: `campaign-enqueue-recipients` grava com
-- `onConflict: 'campaign_id,stakeholder_id'` (upsert que ignora duplicado), mas
-- o unico indice unico desse par era PARCIAL
-- (`... WHERE stakeholder_id IS NOT NULL`). O Postgres nao infere indice parcial
-- sem receber o mesmo predicado, entao toda gravacao caia com 42P10
-- ("there is no unique or exclusion constraint matching the ON CONFLICT
-- specification") e nenhuma campanha ficava com destinatarios.
--
-- Correcao: o indice passa a ser total. A garantia nao muda — `stakeholder_id`
-- nulo nunca conflita num indice unico (NULLS DISTINCT, padrao do Postgres), e
-- a funcao sempre preenche `stakeholder_id` (`_shared/lista-destinatarios.ts:39`
-- declara `stakeholder_id: string`) — mas agora o ON CONFLICT infere o indice.

DROP INDEX IF EXISTS public.idx_campaign_recipients_campaign_stakeholder;

CREATE UNIQUE INDEX idx_campaign_recipients_campaign_stakeholder
  ON public.campaign_recipients (campaign_id, stakeholder_id);

COMMENT ON INDEX public.idx_campaign_recipients_campaign_stakeholder IS
  'A-031: indice total (nao parcial) para que o upsert com onConflict (campaign_id,stakeholder_id) consiga inferi-lo; linha sem stakeholder continua livre, porque NULL nao conflita.';
