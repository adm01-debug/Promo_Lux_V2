-- Espelho de contatos (Singu_V2) e colaboradores (Departamento Pessoal V3).
--
-- Decisao do dono em 2026-12-07 (docs/estado/06-fontes-de-entidades.md):
-- a origem e a fonte unica, o LUX guarda copia somente-leitura. Cada linha
-- carrega o id na origem, o updated_at de origem e o horario da copia, para
-- que a tela possa dizer "sincronizado as X" e a reconciliacao saiba se a
-- copia esta velha.
--
-- Escopo do recorte (medido em 2026-12-07):
--   Singu: 57.475 empresas, das quais 754 fornecedores e 114 transportadoras.
--   O LUX e prospeccao: copiar os 54.546 clientes ativos transformaria a base
--   de prospeccao em segundo CRM e encheria a tela com quem ja compra. Entra
--   so fornecedor e transportadora. O resto fica na origem.
--
-- O que esta migration cria:
--   mirror_origins      - catalogo das origens e o horario do ultimo sync
--   mirror_suppliers    - fornecedores (Singu public.suppliers)
--   mirror_carriers     - transportadoras (Singu public.carriers)
--   mirror_contacts     - contatos (Singu public.contacts), ligados aos dois
--   mirror_employees    - colaboradores (DP public.colaboradores)
--
-- Nao ha FK entre espelho e a origem: sao bancos diferentes. A ligacao e o
-- par (origem, external_id), unico por origem.

-- ---------------------------------------------------------------------------
-- Catalogo de origens e estado do sync
-- ---------------------------------------------------------------------------
create table if not exists public.mirror_origins (
  key          text primary key,
  label        text not null,
  project_ref  text not null,
  last_synced_at timestamptz,
  last_status  text check (last_status in ('ok', 'parcial', 'falha')),
  last_message text,
  last_rows    integer,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.mirror_origins is
  'Origens espelhadas no LUX (Singu_V2, Departamento Pessoal V3) e o horario do ultimo sync. last_synced_at so avanca quando o sync termina inteiro: falha no meio nao rebaixa a copia valida.';

insert into public.mirror_origins (key, label, project_ref)
values
  ('singu', 'Singu_V2 - Cadastro de Empresas e Contatos', 'pgxfvjmuubtbowutlide'),
  ('dp',    'Departamento Pessoal V3',                    'frjbfeamybqsejlvmqbl')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Colunas comuns as quatro tabelas de espelho
-- ---------------------------------------------------------------------------
-- external_id + origin_key identificam a linha na origem. synced_at diz
-- quando esta copia foi gravada. origin_updated_at diz em que versao da
-- origem ela se baseia. removed_at espelha a exclusao da origem sem apagar a
-- linha local: negocio que aponta para o fornecedor continua legivel.

create table if not exists public.mirror_suppliers (
  id             uuid primary key default gen_random_uuid(),
  origin_key     text not null default 'singu' references public.mirror_origins(key),
  external_id    uuid not null,
  company_id     uuid not null,
  name           text not null,
  trade_name     text,
  cnpj           text check (cnpj is null or cnpj ~ '^[0-9]{14}$'),
  email          text,
  phone          text,
  website        text,
  sector         text,
  categoria      text,
  tipo_fornecedor text,
  homologado     boolean not null default false,
  data_homologacao date,
  score_geral    numeric,
  prazo_entrega_medio text,
  pedido_minimo  text,
  forma_pagamento text,
  prazo_pagamento text,
  tem_integracao boolean not null default false,
  raw_data       jsonb,
  origin_updated_at timestamptz,
  synced_at      timestamptz not null default now(),
  removed_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (origin_key, external_id)
);

create table if not exists public.mirror_carriers (
  id             uuid primary key default gen_random_uuid(),
  origin_key     text not null default 'singu' references public.mirror_origins(key),
  external_id    uuid not null,
  company_id     uuid not null,
  name           text not null,
  trade_name     text,
  cnpj           text check (cnpj is null or cnpj ~ '^[0-9]{14}$'),
  email          text,
  phone          text,
  website        text,
  sector         text,
  tipo_transporte text,
  estados_atendidos text,
  cidades_atendidas text,
  prazo_por_trecho text,
  tipo_frete     text,
  transportadora_validada boolean not null default false,
  data_validacao date,
  homologado     boolean not null default false,
  score_geral    numeric,
  observacoes    text,
  raw_data       jsonb,
  origin_updated_at timestamptz,
  synced_at      timestamptz not null default now(),
  removed_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (origin_key, external_id)
);

create table if not exists public.mirror_contacts (
  id             uuid primary key default gen_random_uuid(),
  origin_key     text not null default 'singu' references public.mirror_origins(key),
  external_id    uuid not null,
  company_id     uuid not null,
  full_name      text not null,
  email          text,
  phone          text,
  cargo          text,
  departamento   text,
  -- Papel do contato no espelho: a origem marca a empresa como fornecedor,
  -- transportadora ou cliente; o contato herda isso para a tela filtrar.
  entity_kind    text check (entity_kind in ('fornecedor', 'transportadora')),
  source         text,
  raw_data       jsonb,
  origin_updated_at timestamptz,
  synced_at      timestamptz not null default now(),
  removed_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (origin_key, external_id)
);

create table if not exists public.mirror_employees (
  id             uuid primary key default gen_random_uuid(),
  origin_key     text not null default 'dp' references public.mirror_origins(key),
  external_id    uuid not null,
  full_name      text not null,
  email          text,
  cargo          text,
  cargo_id       uuid,
  departamento   text,
  status         text,
  data_admissao  date,
  raw_data       jsonb,
  origin_updated_at timestamptz,
  synced_at      timestamptz not null default now(),
  removed_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (origin_key, external_id)
);

comment on table public.mirror_suppliers is
  'Copia somente-leitura de Singu_V2.public.suppliers + companies. A edicao continua no Singu.';
comment on table public.mirror_carriers is
  'Copia somente-leitura de Singu_V2.public.carriers + companies. A edicao continua no Singu.';
comment on table public.mirror_contacts is
  'Copia somente-leitura de Singu_V2.public.contacts (so os ligados a fornecedor ou transportadora).';
comment on table public.mirror_employees is
  'Copia somente-leitura de Departamento_Pessoal_V3.public.colaboradores. Sem CPF e sem salario: dado pessoal sensivel nao sai da origem.';

-- ---------------------------------------------------------------------------
-- Indices de leitura na tela
-- ---------------------------------------------------------------------------
create index if not exists idx_mirror_suppliers_cnpj     on public.mirror_suppliers (cnpj) where cnpj is not null;
create index if not exists idx_mirror_suppliers_nome     on public.mirror_suppliers (lower(name));
create index if not exists idx_mirror_carriers_cnpj      on public.mirror_carriers (cnpj) where cnpj is not null;
create index if not exists idx_mirror_contacts_company   on public.mirror_contacts (origin_key, company_id);
create index if not exists idx_mirror_employees_status   on public.mirror_employees (status);

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------
create or replace function public.tg_mirror_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_mirror_origins_updated_at on public.mirror_origins;
create trigger trg_mirror_origins_updated_at before update on public.mirror_origins
  for each row execute function public.tg_mirror_set_updated_at();

drop trigger if exists trg_mirror_suppliers_updated_at on public.mirror_suppliers;
create trigger trg_mirror_suppliers_updated_at before update on public.mirror_suppliers
  for each row execute function public.tg_mirror_set_updated_at();

drop trigger if exists trg_mirror_carriers_updated_at on public.mirror_carriers;
create trigger trg_mirror_carriers_updated_at before update on public.mirror_carriers
  for each row execute function public.tg_mirror_set_updated_at();

drop trigger if exists trg_mirror_contacts_updated_at on public.mirror_contacts;
create trigger trg_mirror_contacts_updated_at before update on public.mirror_contacts
  for each row execute function public.tg_mirror_set_updated_at();

drop trigger if exists trg_mirror_employees_updated_at on public.mirror_employees;
create trigger trg_mirror_employees_updated_at before update on public.mirror_employees
  for each row execute function public.tg_mirror_set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS: leitura para quem tem login e papel na organizacao; escrita so pela
-- rotina de sync (service_role, que ignora RLS).
-- ---------------------------------------------------------------------------
alter table public.mirror_origins   enable row level security;
alter table public.mirror_suppliers enable row level security;
alter table public.mirror_carriers  enable row level security;
alter table public.mirror_contacts  enable row level security;
alter table public.mirror_employees enable row level security;

drop policy if exists mirror_origins_read   on public.mirror_origins;
drop policy if exists mirror_suppliers_read on public.mirror_suppliers;
drop policy if exists mirror_carriers_read  on public.mirror_carriers;
drop policy if exists mirror_contacts_read  on public.mirror_contacts;
drop policy if exists mirror_employees_read on public.mirror_employees;

-- O espelho nao tem organization_id: a origem tambem nao separa por
-- organizacao, e uma copia por organizacao multiplicaria os 754 fornecedores.
-- A leitura fica restrita a usuario autenticado; o estado do sync e so admin.
create policy mirror_origins_read on public.mirror_origins
  for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));

create policy mirror_suppliers_read on public.mirror_suppliers
  for select to authenticated using (true);

create policy mirror_carriers_read on public.mirror_carriers
  for select to authenticated using (true);

create policy mirror_contacts_read on public.mirror_contacts
  for select to authenticated using (true);

create policy mirror_employees_read on public.mirror_employees
  for select to authenticated using (true);

-- Sem grant de escrita para anon/authenticated: a copia e somente-leitura.
revoke all on public.mirror_origins   from anon;
revoke all on public.mirror_suppliers from anon;
revoke all on public.mirror_carriers  from anon;
revoke all on public.mirror_contacts  from anon;
revoke all on public.mirror_employees from anon;

grant select on public.mirror_origins   to authenticated;
grant select on public.mirror_suppliers to authenticated;
grant select on public.mirror_carriers  to authenticated;
grant select on public.mirror_contacts  to authenticated;
grant select on public.mirror_employees to authenticated;

-- A funcao de trigger nasce em public como toda funcao, e por isso executavel
-- por PUBLIC (e por anon) ate que se revogue. Trigger nao precisa de EXECUTE de
-- ninguem: o PostgreSQL roda o gatilho com as privilegios de quem definiu.
-- Fechado aqui porque esta migration e anterior ao ALTER DEFAULT PRIVILEGES da
-- 20261204220000, que nao alcanca em replay as funcoes criadas antes dela.
revoke all on function public.tg_mirror_set_updated_at() from public, anon, authenticated;

-- service_role precisa escrever no sync
grant all on public.mirror_origins   to service_role;
grant all on public.mirror_suppliers to service_role;
grant all on public.mirror_carriers  to service_role;
grant all on public.mirror_contacts  to service_role;
grant all on public.mirror_employees to service_role;
