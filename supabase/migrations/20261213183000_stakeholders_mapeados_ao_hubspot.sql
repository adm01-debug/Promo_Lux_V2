-- G6 (CRM bidirecional): mapeamento dos CONTATOS com o HubSpot.
--
-- A `hubspot-sync` empurrava empresas (item 40) e negocios (item 39), mas
-- deixava os CONTATOS de fora — o CRM do cliente mostrava a conta e a
-- oportunidade, sem as pessoas com quem o vendedor fala. Sem guardar o id do
-- HubSpot, toda execucao criaria uma copia do mesmo contato, porque e-mail e a
-- unica chave natural e o HubSpot recusa duplicata com o mesmo e-mail.
--
-- `hubspot_id` e do contato no CRM; o indice unico por organizacao impede que a
-- mesma linha local aponte para dois contatos e deixa o upsert usar
-- ON CONFLICT. Contato sem id ainda e gravado e ganha o id na primeira
-- sincronizacao.

ALTER TABLE public.stakeholders ADD COLUMN IF NOT EXISTS hubspot_id text;

COMMENT ON COLUMN public.stakeholders.hubspot_id IS
  'G6: id do contato no HubSpot, preenchido pela hubspot-sync. Vazio = ainda nao sincronizado.';

CREATE UNIQUE INDEX IF NOT EXISTS stakeholders_org_hubspot_id_uk
  ON public.stakeholders (organization_id, hubspot_id)
  WHERE hubspot_id IS NOT NULL;