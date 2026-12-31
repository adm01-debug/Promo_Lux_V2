CREATE OR REPLACE FUNCTION public.reatribuir_registros(p_org uuid, p_de uuid, p_para uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_empresas integer := 0;
  v_negocios integer := 0;
  v_tarefas integer := 0;
  v_atividades integer := 0;
  v_campanhas integer := 0;
begin
  PERFORM public.exigir_aal2_admin();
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
$function$
