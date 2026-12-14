CREATE OR REPLACE FUNCTION public.lead_score_modelo_ativo(_org_id uuid)
 RETURNS lead_score_models
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_row public.lead_score_models;
begin
  if auth.uid() is not null and not public.is_org_member(_org_id, auth.uid()) then
    raise exception 'Proibido: lead_score_modelo_ativo exige vinculo com a organizacao'
      using errcode = '42501';
  end if;

  select * into v_row
    from public.lead_score_models
   where organization_id = _org_id and ativo
   order by treinado_em desc
   limit 1;

  return v_row;
end;
$function$
