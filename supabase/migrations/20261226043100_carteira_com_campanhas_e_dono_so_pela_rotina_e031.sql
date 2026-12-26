-- E031 / G02-A7: carteira transferida inteira e dono trocado so' pela rotina.
--
-- 1. `reatribuir_registros` passa a mover campanhas e aceita origem que ja saiu
--    da organizacao, desde que ainda haja registros dela.
-- 2. Ela abortava com "Changing user_id is not allowed" sempre que a origem
--    tinha empresa: `prevent_user_id_change` (devolvido em 20261217060000)
--    recusa qualquer troca. A rotina agora libera a troca, so' em companies e
--    campaigns, so' na organizacao dela e so' enquanto esta' rodando.
-- 3. `contar_registros_do_membro`: a tela nao consegue contar pelo RLS, porque o
--    admin nao enxerga registro `private`/`team` de outra pessoa.
-- 4. A policy "Admins can update organizations" deixava qualquer admin gravar
--    `organizations.owner_id` direto pela API.

create or replace function public.prevent_user_id_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.user_id is distinct from old.user_id
     and not (
       tg_table_name in ('companies', 'campaigns')
       and coalesce(
         current_setting('lux.reatribuicao_org', true) = to_jsonb(old)->>'organization_id',
         false
       )
     )
  then
    raise exception 'Changing user_id is not allowed';
  end if;
  return new;
end;
$$;

create or replace function public.reatribuir_registros(
  p_org uuid,
  p_de uuid,
  p_para uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_empresas integer := 0;
  v_negocios integer := 0;
  v_tarefas integer := 0;
  v_atividades integer := 0;
  v_campanhas integer := 0;
begin
  if auth.uid() is null then
    raise exception 'sem sessao' using errcode = '42501';
  end if;

  if not public.has_org_role(p_org, auth.uid(), 'admin') then
    raise exception 'somente admin da organizacao pode reatribuir registros' using errcode = '42501';
  end if;

  if p_de = p_para then
    raise exception 'origem e destino sao o mesmo usuario' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = p_para
  ) then
    raise exception 'o destino precisa ser membro da organizacao' using errcode = '22023';
  end if;

  perform set_config('lux.reatribuicao_org', p_org::text, true);

  update public.companies set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_empresas = row_count;

  update public.deals set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_negocios = row_count;

  update public.deal_tasks set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_tarefas = row_count;

  update public.deal_activities set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_atividades = row_count;

  update public.campaigns set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_campanhas = row_count;

  perform set_config('lux.reatribuicao_org', '', true);

  -- Quem ja saiu so' e' origem valida se deixou algo para tras nesta organizacao.
  if v_empresas + v_negocios + v_tarefas + v_atividades + v_campanhas = 0
     and not exists (
       select 1 from public.organization_members m
       where m.organization_id = p_org and m.user_id = p_de
     )
  then
    raise exception 'a origem nao e membro nem tem registros na organizacao' using errcode = '22023';
  end if;

  return jsonb_build_object(
    'empresas', v_empresas,
    'negocios', v_negocios,
    'tarefas', v_tarefas,
    'atividades', v_atividades,
    'campanhas', v_campanhas,
    'de', p_de,
    'para', p_para
  );
end;
$$;

comment on function public.reatribuir_registros(uuid, uuid, uuid) is
  'A7/E031: move empresas/negocios/tarefas/atividades/campanhas de um membro (ou ex-membro) para um membro da org. Admin-only.';

create or replace function public.contar_registros_do_membro(
  p_org uuid,
  p_de uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'sem sessao' using errcode = '42501';
  end if;

  if not public.has_org_role(p_org, auth.uid(), 'admin') then
    raise exception 'somente admin da organizacao pode contar registros de um membro' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'empresas', (select count(*) from public.companies where organization_id = p_org and user_id = p_de),
    'negocios', (select count(*) from public.deals where organization_id = p_org and user_id = p_de),
    'tarefas', (select count(*) from public.deal_tasks where organization_id = p_org and user_id = p_de),
    'atividades', (select count(*) from public.deal_activities where organization_id = p_org and user_id = p_de),
    'campanhas', (select count(*) from public.campaigns where organization_id = p_org and user_id = p_de)
  );
end;
$$;

comment on function public.contar_registros_do_membro(uuid, uuid) is
  'E031: quantos registros reatribuir_registros moveria, inclusive os private/team. Admin-only.';

revoke all on function public.contar_registros_do_membro(uuid, uuid) from public;
revoke all on function public.contar_registros_do_membro(uuid, uuid) from anon;
grant execute on function public.contar_registros_do_membro(uuid, uuid) to authenticated;

-- SECURITY INVOKER de proposito: `current_user` e' authenticated na escrita
-- direta pela API e o dono da funcao dentro de `transferir_propriedade`.
-- service_role continua podendo trocar (recuperar org cujo dono sumiu).
create or replace function public.guard_dono_da_organizacao()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
    raise exception 'o dono da organizacao so muda pela rotina transferir_propriedade'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_dono_da_organizacao() from public;
revoke all on function public.guard_dono_da_organizacao() from anon;
revoke all on function public.guard_dono_da_organizacao() from authenticated;

drop trigger if exists trg_organizations_dono_so_pela_rotina on public.organizations;
create trigger trg_organizations_dono_so_pela_rotina
  before update on public.organizations
  for each row
  when (old.owner_id is distinct from new.owner_id)
  execute function public.guard_dono_da_organizacao();
