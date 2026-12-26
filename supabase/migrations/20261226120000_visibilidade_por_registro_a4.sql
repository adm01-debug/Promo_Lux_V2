-- =========================================================================
-- E106 (G02-A4) - negocio herda a regra de visibilidade da empresa.
--
-- Decisao registrada (ADR-055, D16 opcao A): o negocio nao ganha campo
-- `visibility` proprio. Ele herda a visibilidade da empresa vinculada,
-- exatamente como campanhas ja fazem. Negocio sem empresa (company_id nulo)
-- continua visivel para toda a organizacao - e o comportamento de hoje.
--
-- Antes: "Members view deals" liberava para todo membro da organizacao, sem
-- olhar a empresa. Quem abria um negocio de empresa privada via o titulo, o
-- valor e o cliente de um registro reservado de outro vendedor.
--
-- Depois: o negocio so aparece quando a empresa vinculada aparece. As tabelas
-- satelites (atividades, tarefas e previsoes) seguem o mesmo negocio, senao a
-- timeline entregaria o conteudo do negocio escondido.
--
-- `DROP POLICY IF EXISTS` + `CREATE POLICY`: idempotente e sem guarda por
-- nome de policy (regra 6 de scripts/check-migrations.sh).
-- =========================================================================

-- 1) deps_da_regra: regra unica, sem repetir a consulta em cada policy.
--    Sem security definer: a consulta roda com o privilegio de quem le, e o
--    SELECT em `companies` ja passa pela policy de companies - o que daria
--    recursao se a funcao mexesse em `deals`. Ela so consulta `companies`,
--    nunca `deals`, entao nao ha ciclo.
create or replace function public.deal_visivel(_company_id uuid, _owner_id uuid, _org_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  -- Negocio sem empresa: herda o padrao 'org' (todos os membros da organizacao),
  -- que e o comportamento atual e o que a E106 manda preservar.
  select case
    when _company_id is null then true
    else exists (
      select 1
      from public.companies c
      where c.id = _company_id
        and c.deleted_at is null
        and public.pode_ver_registro(c.visibility, c.user_id, c.organization_id)
    )
  end;
$$;

comment on function public.deal_visivel(uuid, uuid, uuid)
  is 'E106/D16(A): o negocio herda a visibilidade da empresa vinculada; sem empresa, todos da organizacao veem.';

revoke execute on function public.deal_visivel(uuid, uuid, uuid) from anon;
revoke execute on function public.deal_visivel(uuid, uuid, uuid) from public;
grant execute on function public.deal_visivel(uuid, uuid, uuid) to authenticated;
grant execute on function public.deal_visivel(uuid, uuid, uuid) to service_role;

-- 2) deals
drop policy if exists "Members view deals" on public.deals;

create policy "Members view deals"
  on public.deals
  for select
  to authenticated
  using (
    deleted_at is null
    and public.is_org_member(organization_id, auth.uid())
    and public.deal_visivel(company_id, user_id, organization_id)
  );

-- 3) deal_activities: herda do negocio
drop policy if exists "Members view deal_activities" on public.deal_activities;

create policy "Members view deal_activities"
  on public.deal_activities
  for select
  to authenticated
  using (
    public.is_org_member(organization_id, auth.uid())
    and exists (
      select 1
      from public.deals d
      where d.id = deal_activities.deal_id
        and d.deleted_at is null
        and public.deal_visivel(d.company_id, d.user_id, d.organization_id)
    )
  );

-- 4) deal_tasks: herda do negocio
drop policy if exists "Members view deal_tasks" on public.deal_tasks;

create policy "Members view deal_tasks"
  on public.deal_tasks
  for select
  to authenticated
  using (
    public.is_org_member(organization_id, auth.uid())
    and exists (
      select 1
      from public.deals d
      where d.id = deal_tasks.deal_id
        and d.deleted_at is null
        and public.deal_visivel(d.company_id, d.user_id, d.organization_id)
    )
  );

-- 5) deal_predictions: herda do negocio
drop policy if exists "Members view deal_predictions" on public.deal_predictions;

create policy "Members view deal_predictions"
  on public.deal_predictions
  for select
  to authenticated
  using (
    public.is_org_member(organization_id, auth.uid())
    and exists (
      select 1
      from public.deals d
      where d.id = deal_predictions.deal_id
        and d.deleted_at is null
        and public.deal_visivel(d.company_id, d.user_id, d.organization_id)
    )
  );

-- Reverter: recriar as 4 policies com `public.is_org_member(organization_id, auth.uid())`
-- (e `deleted_at is null` so em deals) e depois `drop function public.deal_visivel(uuid, uuid, uuid);`.