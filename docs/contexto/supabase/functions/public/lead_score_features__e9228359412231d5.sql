CREATE OR REPLACE FUNCTION public.lead_score_features(_stakeholder_id uuid)
 RETURNS TABLE(cargo_decisor numeric, cargo_gestor numeric, cargo_operacional numeric, tem_email numeric, tem_telefone numeric, tem_linkedin numeric, contato_30d numeric, confianca numeric, rede_ampla numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_sh public.stakeholders;
  v_seniority text;
  v_membros int;
begin
  select * into v_sh from public.stakeholders where id = _stakeholder_id;
  if not found then
    return;
  end if;

  -- GUARD: service/cron abre conexao sem auth.uid(); usuario precisa ser membro da org.
  if auth.uid() is not null and not public.is_org_member(v_sh.organization_id, auth.uid()) then
    raise exception 'Proibido: lead_score_features exige vinculo com a organizacao'
      using errcode = '42501';
  end if;

  v_seniority := lower(coalesce(v_sh.seniority, '') || ' ' || coalesce(v_sh.role, ''));
  select count(*) into v_membros
    from public.stakeholders s2
   where s2.company_id = v_sh.company_id
     and s2.organization_id = v_sh.organization_id
     and s2.deleted_at is null
     and v_sh.company_id is not null;

  return query select
    case when v_seniority ~ '(ceo|cto|cfo|coo|cmo|founder|socio|sócio|diretor|director|vp|head|chief)' then 1 else 0 end::numeric,
    case when v_seniority ~ '(gerente|manager|coordenador|coordinator|lead|lider|líder)' then 1 else 0 end::numeric,
    case when v_seniority ~ '(analista|analyst|assistente|assistant|estagiario|estagiário|intern)' then 1 else 0 end::numeric,
    case when coalesce(v_sh.email, '') <> '' then 1 else 0 end::numeric,
    case when coalesce(v_sh.phone, '') <> '' then 1 else 0 end::numeric,
    case when coalesce(v_sh.linkedin_url, '') <> '' then 1 else 0 end::numeric,
    case when v_sh.last_contacted_at is not null
              and v_sh.last_contacted_at > now() - interval '30 days' then 1 else 0 end::numeric,
    least(1, greatest(0, coalesce(v_sh.confidence_score, 0)::numeric / 100)),
    case when v_membros >= 2 then 1 else 0 end::numeric;
end;
$function$
