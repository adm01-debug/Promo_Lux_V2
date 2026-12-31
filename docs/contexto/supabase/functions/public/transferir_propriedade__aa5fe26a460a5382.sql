CREATE OR REPLACE FUNCTION public.transferir_propriedade(p_org uuid, p_novo_dono uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_dono_atual uuid;
begin
  PERFORM public.exigir_aal2_admin();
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
$function$
