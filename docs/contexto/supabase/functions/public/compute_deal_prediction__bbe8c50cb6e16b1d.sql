CREATE OR REPLACE FUNCTION public.compute_deal_prediction(_deal_id uuid)
 RETURNS TABLE(win_probability integer, predicted_close_date date, weighted_value numeric, drivers jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_deal public.deals;
  v_stage public.deal_stages;
  v_drivers jsonb := '{}'::jsonb;
  v_prob int := 0;
  v_idle_days int := 0;
  v_acts int := 0;
  v_date date;
begin
  select * into v_deal from public.deals where id = _deal_id;
  if not found then
    return query select 0, null::date, 0::numeric, '{}'::jsonb;
    return;
  end if;

  -- A-011: o id do negocio vinha do cliente. Sem este portao, qualquer usuario
  -- logado lia estagio, probabilidade e valor ponderado de OUTRA empresa. A
  -- resposta e a mesma de "nao encontrado" de proposito: nao serve de oraculo
  -- para descobrir se o id existe.
  if not public.chamada_de_servico()
     and not public.is_org_member(v_deal.organization_id, auth.uid()) then
    return query select 0, null::date, 0::numeric, '{}'::jsonb;
    return;
  end if;

  select * into v_stage from public.deal_stages where id = v_deal.stage_id;

  -- base: a probabilidade que o proprio funil declara para o estagio
  v_prob := coalesce(v_stage.probability, 0);
  v_drivers := v_drivers || jsonb_build_object('probabilidade_estagio', v_prob,
    'estagio', coalesce(v_stage.name, 'sem_estagio'));

  -- deals fechados usam closed_at, nao a previsao
  select count(*) into v_acts
  from public.deal_activities where deal_id = _deal_id;

  -- tempo parado penaliza: quanto mais dias sem atividade, menor a chance
  v_idle_days := greatest(0, extract(day from now() - coalesce(
    (select max(created_at) from public.deal_activities where deal_id = _deal_id),
    v_deal.updated_at, v_deal.created_at))::int);

  -- Penalidade PROPORCIONAL, nao absoluta: subtrair pontos fixos zerava deals
  -- de estagio inicial (20% - 25 = 0). Multiplicar preserva a ordem relativa
  -- do funil e nunca zera a previsao de um deal apenas por estar parado.
  if v_idle_days > 30 then
    v_prob := round(v_prob * 0.6)::int;
    v_drivers := v_drivers || '{"fator_inatividade_30d":0.6}';
  elsif v_idle_days > 14 then
    v_prob := round(v_prob * 0.8)::int;
    v_drivers := v_drivers || '{"fator_inatividade_14d":0.8}';
  elsif v_idle_days <= 3 then
    v_prob := v_prob + 8; v_drivers := v_drivers || '{"bonus_atividade_recente":8}';
  end if;

  -- engajamento registrado (atividades) soma ate 12 pontos
  if v_acts >= 5 then
    v_prob := v_prob + 12; v_drivers := v_drivers || jsonb_build_object('bonus_atividades', 12);
  elsif v_acts >= 2 then
    v_prob := v_prob + 6; v_drivers := v_drivers || jsonb_build_object('bonus_atividades', 6);
  elsif v_acts = 0 then
    v_prob := v_prob - 5; v_drivers := v_drivers || jsonb_build_object('sem_atividades', -5);
  end if;

  v_prob := least(100, greatest(0, v_prob));

  -- data prevista: a manual quando existe, senao estimativa por estagio
  v_date := coalesce(v_deal.expected_close_date,
    (now() + make_interval(days => greatest(7, (100 - v_prob) / 2)))::date);

  return query select
    v_prob,
    v_date,
    round(coalesce(v_deal.value, 0) * v_prob / 100.0, 2),
    v_drivers || jsonb_build_object('dias_sem_atividade', v_idle_days, 'atividades', v_acts);
end;
$function$
