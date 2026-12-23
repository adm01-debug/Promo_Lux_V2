-- Vinculo da empresa com o CRM externo, um por provedor (gap G6 / R3.6).
--
-- Por que precisa existir: o pull do `hubspot-sync` casa o registro pelo
-- `companies.hubspot_id`, e o push do `salesforce-sync`/`pipedrive-sync` sempre
-- procurou a empresa la fora por site/nome. Sem a coluna, o pull do HubSpot
-- nunca acerta nenhuma linha (`.eq()` em coluna inexistente) e os outros dois
-- voltam a procurar por nome -- dois clientes homonimos viram um so.
--
-- Medido em producao em 2026-12-23, antes desta migration: `companies` tinha
-- `hubspot_id` em 0 linhas de `information_schema.columns` (so `deals` e
-- `stakeholders` tinham) e `org_integrations` estava vazia, ou seja, nada a
-- migrar. Os campos ficam `text` para guardar o Id do Salesforce (18 chars, com
-- caixa) e o numero do Pipedrive sem conversao.

alter table public.companies
  add column if not exists hubspot_id text,
  add column if not exists salesforce_id text,
  add column if not exists pipedrive_id text;

-- O pull busca "todas as empresas de uma org com este id externo": o indice
-- repetindo `organization_id` primeiro serve a esse filtro exato.
create index if not exists companies_org_hubspot_id_idx
  on public.companies (organization_id, hubspot_id)
  where hubspot_id is not null;
create index if not exists companies_org_salesforce_id_idx
  on public.companies (organization_id, salesforce_id)
  where salesforce_id is not null;
create index if not exists companies_org_pipedrive_id_idx
  on public.companies (organization_id, pipedrive_id)
  where pipedrive_id is not null;

comment on column public.companies.hubspot_id is
  'Id da empresa no HubSpot; chave do pull bidirecional (hubspot-sync).';
comment on column public.companies.salesforce_id is
  'Id da conta no Salesforce; evita recasar empresa homonima no push (salesforce-sync).';
comment on column public.companies.pipedrive_id is
  'Id da organizacao no Pipedrive; evita recasar empresa homonima no push (pipedrive-sync).';
