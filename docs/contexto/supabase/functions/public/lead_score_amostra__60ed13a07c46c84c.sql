CREATE OR REPLACE FUNCTION public.lead_score_amostra(_org_id uuid)
 RETURNS TABLE(cargo_decisor numeric, cargo_gestor numeric, cargo_operacional numeric, tem_email numeric, tem_telefone numeric, tem_linkedin numeric, contato_30d numeric, confianca numeric, rede_ampla numeric, y integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is not null and not public.is_org_member(_org_id, auth.uid()) then
    raise exception 'Proibido: lead_score_amostra exige vinculo com a organizacao'
      using errcode = '42501';
  end if;

  return query
  select f.cargo_decisor, f.cargo_gestor, f.cargo_operacional, f.tem_email, f.tem_telefone,
         f.tem_linkedin, f.contato_30d, f.confianca, f.rede_ampla, t.y
    from public.stakeholders s
    cross join lateral public.lead_score_features(s.id) f
    cross join lateral (
      select case
               when exists (
                 select 1 from public.deals d
                   join public.deal_stages ds on ds.id = d.stage_id
                  where d.organization_id = _org_id
                    and d.company_id = s.company_id
                    and d.deleted_at is null
                    and ds.type = 'won') then 1
               when exists (
                 select 1 from public.deals d
                   join public.deal_stages ds on ds.id = d.stage_id
                  where d.organization_id = _org_id
                    and d.company_id = s.company_id
                    and d.deleted_at is null
                    and ds.type = 'lost') then 0
               else null end as y
    ) t
   where s.organization_id = _org_id
     and s.deleted_at is null
     and s.company_id is not null
     and t.y is not null;
end;
$function$
