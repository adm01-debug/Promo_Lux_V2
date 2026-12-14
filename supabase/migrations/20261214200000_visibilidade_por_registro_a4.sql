-- Gap A4 — compartilhamento com visibilidade configurável (privado/time/org).
--
-- Antes: todo registro era visível para a organização inteira
-- (`Members view companies/campaigns` só checava `is_org_member`). Não existia
-- nem coluna `visibility`, nem o conceito de "time".
--
-- Regressão zero: o default é 'org', que é exatamente o comportamento atual.
-- Um registro só muda de comportamento quando alguém escolhe 'private' ou
-- 'team' explicitamente.
--
--   private = só o dono (`user_id`) vê;
--   team    = quem está em pelo menos um time do dono vê;
--   org     = qualquer membro da organização vê (default).

-- ---------------------------------------------------------------------------
-- 1) Times e membros de time
-- ---------------------------------------------------------------------------
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint teams_nome_nao_vazio check (length(btrim(name)) > 0)
);

comment on table public.teams is 'Times dentro de uma organização; base do compartilhamento com visibilidade = team (gap A4).';

create unique index if not exists teams_org_nome_unico
  on public.teams (organization_id, lower(btrim(name)))
  where deleted_at is null;

create index if not exists idx_teams_org
  on public.teams (organization_id)
  where deleted_at is null;

create table if not exists public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  added_by uuid not null default auth.uid(),
  added_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

comment on table public.team_members is 'Membros de um time (public.teams). Usado por pode_ver_registro para visibilidade = team.';

create index if not exists idx_team_members_user
  on public.team_members (organization_id, user_id);
create index if not exists idx_team_members_team
  on public.team_members (team_id);

alter table public.teams enable row level security;
alter table public.team_members enable row level security;

revoke all on public.teams from anon;
revoke all on public.team_members from anon;
grant select, insert, update, delete on public.teams to authenticated;
grant select, insert, delete on public.team_members to authenticated;
grant all on public.teams to service_role;
grant all on public.team_members to service_role;

drop policy if exists "Members view teams" on public.teams;
create policy "Members view teams" on public.teams
  for select to authenticated
  using (public.is_org_member(organization_id, auth.uid()) and deleted_at is null);

drop policy if exists "Managers create teams" on public.teams;
create policy "Managers create teams" on public.teams
  for insert to authenticated
  with check (public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role));

drop policy if exists "Managers update teams" on public.teams;
create policy "Managers update teams" on public.teams
  for update to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role))
  with check (public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role));

drop policy if exists "Managers delete teams" on public.teams;
create policy "Managers delete teams" on public.teams
  for delete to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role));

drop policy if exists "Members view team members" on public.team_members;
create policy "Members view team members" on public.team_members
  for select to authenticated
  using (public.is_org_member(organization_id, auth.uid()));

drop policy if exists "Managers add team members" on public.team_members;
create policy "Managers add team members" on public.team_members
  for insert to authenticated
  with check (
    public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role)
    and exists (
      select 1 from public.teams t
      where t.id = team_id and t.organization_id = team_members.organization_id and t.deleted_at is null
    )
    and public.is_org_member(organization_id, user_id)
  );

drop policy if exists "Managers remove team members" on public.team_members;
create policy "Managers remove team members" on public.team_members
  for delete to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role));

-- ---------------------------------------------------------------------------
-- 2) Coluna visibility nos registros compartilháveis
-- ---------------------------------------------------------------------------
alter table public.companies add column if not exists visibility text not null default 'org';
alter table public.campaigns add column if not exists visibility text not null default 'org';

comment on column public.companies.visibility is 'private = só o dono; team = membros de um time do dono; org = toda a organização (default).';
comment on column public.campaigns.visibility is 'private = só o dono; team = membros de um time do dono; org = toda a organização (default).';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'companies_visibility_check') then
    alter table public.companies
      add constraint companies_visibility_check check (visibility in ('private', 'team', 'org'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'campaigns_visibility_check') then
    alter table public.campaigns
      add constraint campaigns_visibility_check check (visibility in ('private', 'team', 'org'));
  end if;
end $$;

create index if not exists idx_companies_visibility
  on public.companies (organization_id, visibility)
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- 3) Helper de leitura por visibilidade
-- ---------------------------------------------------------------------------
create or replace function public.pode_ver_registro(
  _visibility text,
  _owner_id uuid,
  _org_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null then false
    when _owner_id = auth.uid() then true
    when _visibility is null or _visibility = 'org' then public.is_org_member(_org_id, auth.uid())
    when _visibility = 'team' then
      public.is_org_member(_org_id, auth.uid())
      and exists (
        select 1
        from public.team_members tm_dono
        join public.team_members tm_eu on tm_eu.team_id = tm_dono.team_id
        where tm_dono.user_id = _owner_id
          and tm_eu.user_id = auth.uid()
          and tm_dono.organization_id = _org_id
      )
    else false
  end;
$$;

comment on function public.pode_ver_registro(text, uuid, uuid)
  is 'Regra de leitura por visibilidade do registro (A4): dono sempre vê; org exige membro; team exige time em comum.';

revoke execute on function public.pode_ver_registro(text, uuid, uuid) from anon;
revoke execute on function public.pode_ver_registro(text, uuid, uuid) from public;
grant execute on function public.pode_ver_registro(text, uuid, uuid) to authenticated;
grant execute on function public.pode_ver_registro(text, uuid, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 4) Policies de leitura passam a respeitar a visibilidade
-- ---------------------------------------------------------------------------
drop policy if exists "Members view companies" on public.companies;
create policy "Members view companies" on public.companies
  for select to authenticated
  using (
    deleted_at is null
    and public.is_org_member(organization_id, auth.uid())
    and public.pode_ver_registro(visibility, user_id, organization_id)
  );

drop policy if exists "Members view campaigns" on public.campaigns;
create policy "Members view campaigns" on public.campaigns
  for select to authenticated
  using (
    deleted_at is null
    and public.is_org_member(organization_id, auth.uid())
    and public.pode_ver_registro(visibility, user_id, organization_id)
  );
