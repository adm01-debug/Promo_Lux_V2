CREATE OR REPLACE FUNCTION public.refresh_lead_score(_stakeholder_id uuid)
 RETURNS lead_scores
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_calc record;
  v_sh public.stakeholders;
  v_row public.lead_scores;
begin
  select * into v_sh from public.stakeholders where id = _stakeholder_id;
  if not found then
    raise exception 'stakeholder % nao encontrado', _stakeholder_id;
  end if;

  select * into v_calc from public.lead_score_com_modelo(_stakeholder_id);

  insert into public.lead_scores (stakeholder_id, organization_id, user_id, score, tier, signals, model_version)
  values (_stakeholder_id, v_sh.organization_id, coalesce(v_sh.user_id, auth.uid()), v_calc.score, v_calc.tier, v_calc.signals, v_calc.modelo)
  on conflict (stakeholder_id) do update
    set score = excluded.score,
        tier = excluded.tier,
        signals = excluded.signals,
        model_version = excluded.model_version,
        computed_at = now(),
        updated_at = now()
  returning * into v_row;

  return v_row;
end;
$function$
