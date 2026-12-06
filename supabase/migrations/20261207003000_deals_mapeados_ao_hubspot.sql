-- Item 39 (mapa 08-reverificacao-2026-12-05): sincronizar negocios com o CRM.
--
-- A `hubspot-sync` so empurrava EMPRESAS. Negocio (deal) ficava de fora, entao
-- o CRM do cliente mostrava a conta sem nenhuma oportunidade nela - a parte
-- que o vendedor de fato usa.
--
-- O impedimento nao era a chamada de API: era o mapeamento. O codigo atual
-- decide "criar ou atualizar" procurando a empresa pelo dominio. Negocio nao
-- tem chave natural: sem guardar o id do HubSpot, toda execucao criaria uma
-- copia do mesmo negocio. Por isso a coluna nasce junto com o codigo.
--
-- `hubspot_id` e do deal no CRM; o indice unico por organizacao impede que a
-- mesma linha local aponte para dois negocios e deixa o upsert usar
-- ON CONFLICT. Negocio sem id ainda e gravado (os existentes) e ganha o id na
-- primeira sincronizacao.

ALTER TABLE public.deals ADD COLUMN IF NOT EXISTS hubspot_id text;

COMMENT ON COLUMN public.deals.hubspot_id IS
  'Item 39: id do negocio no HubSpot, preenchido pela hubspot-sync. Vazio = ainda nao sincronizado.';

CREATE UNIQUE INDEX IF NOT EXISTS deals_org_hubspot_id_uk
  ON public.deals (organization_id, hubspot_id)
  WHERE hubspot_id IS NOT NULL;
