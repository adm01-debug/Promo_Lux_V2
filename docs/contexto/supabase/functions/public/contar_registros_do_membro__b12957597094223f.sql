CREATE OR REPLACE FUNCTION public.contar_registros_do_membro(p_org uuid, p_de uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
