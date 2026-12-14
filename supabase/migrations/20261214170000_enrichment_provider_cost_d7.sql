-- D7 do GAPS-ENTERPRISE: waterfall de enriquecimento com rastreio de custo.
--
-- Hoje o unico orquestrador com credencial ativa e `oracle-enrich-contact`
-- (LeadContact, cookie no vault); Lusha ja tem reveal/search/cookie-health, mas
-- roda como acao separada. Nada registra QUEM respondeu, em QUE ordem e por
-- quanto credito -- entao nao da para provar custo nem decidir quando parar de
-- gastar num contato.
--
-- Esta migration cria `enrichment_provider_runs`: uma linha por tentativa de
-- provider dentro da tentativa de enriquecimento de um contato, com ordem,
-- resultado, campos devolvidos e custo estimado/real.
--
-- Custo: o preco por unidade fica em `enrichment_provider_pricing`, editavel
-- por organizacao (o contrato comercial muda; o codigo nao chuta preco).
-- `cost_estimated` = preco vigente x 1 chamada; `cost_actual` fica nulo ate
-- alguem (ou o provider) devolver o valor cobrado.

create table if not exists public.enrichment_provider_pricing (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  provider text not null,
  capability text not null check (capability in ('email', 'phone', 'both')),
  unit_cost_usd numeric(12, 6) not null default 0 check (unit_cost_usd >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, provider, capability)
);

drop trigger if exists trg_enrichment_provider_pricing_updated on public.enrichment_provider_pricing;
create trigger trg_enrichment_provider_pricing_updated before update on public.enrichment_provider_pricing
  for each row execute function public.update_updated_at_column();

create table if not exists public.enrichment_provider_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  -- contato alvo: `lusha_contacts` (o mesmo contato que oracle-enrich-contact
  -- atualiza). Sem FK de proposito: o custo precisa sobreviver a exclusao do
  -- contato para fechar o mes.
  contact_id uuid,
  -- tentativa: agrupa as linhas do waterfall de um mesmo clique.
  attempt_id uuid not null default gen_random_uuid(),
  provider text not null,
  capability text not null check (capability in ('email', 'phone')),
  -- ordem da tentativa no waterfall (1 = primeiro provider)
  attempt_order integer not null default 1 check (attempt_order > 0),
  status text not null check (status in ('hit', 'miss', 'error', 'skipped')),
  fields_found text[] not null default '{}',
  cost_estimated numeric(12, 6) not null default 0 check (cost_estimated >= 0),
  cost_actual numeric(12, 6) check (cost_actual is null or cost_actual >= 0),
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  http_status integer,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists idx_enrichment_provider_runs_org_created
  on public.enrichment_provider_runs (organization_id, created_at desc);
create index if not exists idx_enrichment_provider_runs_contact
  on public.enrichment_provider_runs (contact_id, created_at desc) where contact_id is not null;
create index if not exists idx_enrichment_provider_runs_attempt
  on public.enrichment_provider_runs (attempt_id, attempt_order);

alter table public.enrichment_provider_pricing enable row level security;
alter table public.enrichment_provider_runs enable row level security;

-- Grants: sem eles o PostgREST responde permission denied mesmo com a policy
-- certa. Espelham `lead_score_models`: leitura para membro autenticado, escrita
-- total apenas para o service_role (quem grava run e preco e a edge function).
grant select on table public.enrichment_provider_pricing to authenticated;
grant all on table public.enrichment_provider_pricing to service_role;
grant select on table public.enrichment_provider_runs to authenticated;
grant all on table public.enrichment_provider_runs to service_role;

create policy "Members view enrichment_provider_pricing" on public.enrichment_provider_pricing
  for select to authenticated
  using (public.is_org_member(organization_id, auth.uid()));
create policy "Admins manage enrichment_provider_pricing" on public.enrichment_provider_pricing
  for all to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'admin'))
  with check (public.has_org_role(organization_id, auth.uid(), 'admin'));
create policy "Service manage enrichment_provider_pricing" on public.enrichment_provider_pricing
  for all to service_role using (true) with check (true);

create policy "Members view enrichment_provider_runs" on public.enrichment_provider_runs
  for select to authenticated
  using (public.is_org_member(organization_id, auth.uid()));
create policy "Service manage enrichment_provider_runs" on public.enrichment_provider_runs
  for all to service_role using (true) with check (true);

-- Resumo por periodo: e o que a tela de custo consome. SECURITY INVOKER de
-- proposito -- a RLS de enrichment_provider_runs ja limita a organizacao do
-- usuario, entao a RPC nao precisa (nem deve) furar permissao.
create or replace function public.enrichment_cost_summary(
  _days integer default 30
)
returns table (
  provider text,
  capability text,
  runs bigint,
  hits bigint,
  misses bigint,
  errors bigint,
  hit_rate numeric,
  cost_estimated numeric,
  cost_actual numeric,
  avg_latency_ms numeric,
  last_run_at timestamptz
)
language sql
stable
set search_path = public, pg_temp
as $$
  select
    r.provider,
    r.capability,
    count(*)::bigint as runs,
    count(*) filter (where r.status = 'hit')::bigint as hits,
    count(*) filter (where r.status = 'miss')::bigint as misses,
    count(*) filter (where r.status = 'error')::bigint as errors,
    case when count(*) > 0
      then round(count(*) filter (where r.status = 'hit')::numeric * 100 / count(*), 1)
      else 0 end as hit_rate,
    coalesce(sum(r.cost_estimated), 0)::numeric as cost_estimated,
    coalesce(sum(r.cost_actual), 0)::numeric as cost_actual,
    round(avg(r.latency_ms)::numeric, 0) as avg_latency_ms,
    max(r.created_at) as last_run_at
  from public.enrichment_provider_runs r
  where r.created_at >= now() - make_interval(days => greatest(coalesce(_days, 30), 1))
  group by r.provider, r.capability
  order by sum(r.cost_estimated) desc nulls last, runs desc;
$$;

revoke all on function public.enrichment_cost_summary(integer) from public, anon;
grant execute on function public.enrichment_cost_summary(integer) to authenticated, service_role;

comment on table public.enrichment_provider_runs is
  'D7: uma linha por tentativa de provider (hit/miss/error) com custo, latencia e ordem no waterfall.';
comment on table public.enrichment_provider_pricing is
  'D7: preco por chamada de cada provider/capacidade, por organizacao. Base do cost_estimated em enrichment_provider_runs.';