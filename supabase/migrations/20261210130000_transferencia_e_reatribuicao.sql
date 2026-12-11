-- A7: transferencia de propriedade da organizacao e reatribuicao de registros.
--
-- Gap A7 do docs/auditoria-planejado/02-gaps-enterprise.md: quando alguem sai do
-- workspace, as empresas, negocios, tarefas e atividades ficam presas ao user_id
-- antigo — somem dos paineis "meus" do time, saem da contagem de trabalho da
-- pessoa e, como companies.user_id tem ON DELETE CASCADE para auth.users, a
-- exclusao do usuario levaria junto o cadastro das empresas.
--
-- Sem UI, a unica saida era UPDATE direto: a policy "Admins can update
-- organizations" permite a QUALQUER admin trocar organizations.owner_id sem
-- verificar se o destino e membro da org, deixando a org sem dono valido.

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

  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = p_de
  ) then
    raise exception 'a origem nao e membro da organizacao' using errcode = '22023';
  end if;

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

  return jsonb_build_object(
    'empresas', v_empresas,
    'negocios', v_negocios,
    'tarefas', v_tarefas,
    'atividades', v_atividades,
    'de', p_de,
    'para', p_para
  );
end;
$$;

comment on function public.reatribuir_registros(uuid, uuid, uuid) is
  'A7: move empresas/negocios/tarefas/atividades de um membro para outro dentro da org. Admin-only.';

create or replace function public.transferir_propriedade(
  p_org uuid,
  p_novo_dono uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dono_atual uuid;
begin
  if auth.uid() is null then
    raise exception 'sem sessao' using errcode = '42501';
  end if;

  select o.owner_id into v_dono_atual
    from public.organizations o
   where o.id = p_org;

  if v_dono_atual is null then
    raise exception 'organizacao nao encontrada' using errcode = '22023';
  end if;

  if v_dono_atual <> auth.uid() then
    raise exception 'somente o dono atual pode transferir a propriedade' using errcode = '42501';
  end if;

  if p_novo_dono = v_dono_atual then
    raise exception 'o destino ja e o dono' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = p_novo_dono
  ) then
    raise exception 'o novo dono precisa ser membro da organizacao' using errcode = '22023';
  end if;

  -- Dono sem papel de admin fica sem acesso administrativo: promove antes de trocar.
  update public.organization_members
     set role = 'admin'
   where organization_id = p_org and user_id = p_novo_dono and role <> 'admin';

  update public.organizations
     set owner_id = p_novo_dono
   where id = p_org;

  return jsonb_build_object('organizacao', p_org, 'dono_anterior', v_dono_atual, 'novo_dono', p_novo_dono);
end;
$$;

comment on function public.transferir_propriedade(uuid, uuid) is
  'A7: troca organizations.owner_id, exigindo que o chamador seja o dono atual e o destino um membro (promovido a admin).';

revoke all on function public.reatribuir_registros(uuid, uuid, uuid) from public;
revoke all on function public.reatribuir_registros(uuid, uuid, uuid) from anon;
grant execute on function public.reatribuir_registros(uuid, uuid, uuid) to authenticated;

revoke all on function public.transferir_propriedade(uuid, uuid) from public;
revoke all on function public.transferir_propriedade(uuid, uuid) from anon;
grant execute on function public.transferir_propriedade(uuid, uuid) to authenticated;
