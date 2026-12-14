CREATE OR REPLACE FUNCTION public.lead_score_com_modelo(_stakeholder_id uuid)
 RETURNS TABLE(score integer, tier text, signals jsonb, modelo text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_sh public.stakeholders;
  v_m public.lead_score_models;
  v_bruto numeric;
  v_min numeric;
  v_max numeric;
  v_score int;
  v_contrib jsonb;
begin
  select * into v_sh from public.stakeholders where id = _stakeholder_id;
  if not found then
    return query select 0, 'cold'::text, '{}'::jsonb, 'heuristica'::text;
    return;
  end if;

  if auth.uid() is not null and not public.is_org_member(v_sh.organization_id, auth.uid()) then
    raise exception 'Proibido: lead_score_com_modelo exige vinculo com a organizacao'
      using errcode = '42501';
  end if;

  select * into v_m
    from public.lead_score_models
   where organization_id = v_sh.organization_id and ativo
   order by treinado_em desc
   limit 1;

  if not found then
    return query select c.score, c.tier, c.signals, 'heuristica'::text
                   from public.compute_lead_score(_stakeholder_id) c;
    return;
  end if;

  v_min := (v_m.escala ->> 'min')::numeric;
  v_max := (v_m.escala ->> 'max')::numeric;
  v_bruto := public.lead_score_bruto_stakeholder(_stakeholder_id, v_m.pesos);

  if v_bruto is null or v_min is null or v_max is null or v_max - v_min <= 0 then
    return query select c.score, c.tier, c.signals, 'heuristica'::text
                   from public.compute_lead_score(_stakeholder_id) c;
    return;
  end if;

  v_score := round(100 * greatest(0, least(1, (v_bruto - v_min) / (v_max - v_min))));

  select jsonb_build_object(
           'cargo_decisor', round(coalesce((v_m.pesos ->> 'cargo_decisor')::numeric, 0) * f.cargo_decisor, 4),
           'cargo_gestor', round(coalesce((v_m.pesos ->> 'cargo_gestor')::numeric, 0) * f.cargo_gestor, 4),
           'cargo_operacional', round(coalesce((v_m.pesos ->> 'cargo_operacional')::numeric, 0) * f.cargo_operacional, 4),
           'tem_email', round(coalesce((v_m.pesos ->> 'tem_email')::numeric, 0) * f.tem_email, 4),
           'tem_telefone', round(coalesce((v_m.pesos ->> 'tem_telefone')::numeric, 0) * f.tem_telefone, 4),
           'tem_linkedin', round(coalesce((v_m.pesos ->> 'tem_linkedin')::numeric, 0) * f.tem_linkedin, 4),
           'contato_30d', round(coalesce((v_m.pesos ->> 'contato_30d')::numeric, 0) * f.contato_30d, 4),
           'confianca', round(coalesce((v_m.pesos ->> 'confianca')::numeric, 0) * f.confianca, 4),
           'rede_ampla', round(coalesce((v_m.pesos ->> 'rede_ampla')::numeric, 0) * f.rede_ampla, 4)
         )
    into v_contrib
    from public.lead_score_features(_stakeholder_id) f;

  return query select
    v_score,
    case when v_score >= v_m.limiar then 'hot'
         when v_score >= greatest(20, round(v_m.limiar * 0.6)) then 'warm'
         else 'cold' end,
    jsonb_build_object('modelo', v_m.versao, 'bruto', round(v_bruto, 6), 'contribuicoes', coalesce(v_contrib, '{}'::jsonb)),
    v_m.versao;
end;
$function$
