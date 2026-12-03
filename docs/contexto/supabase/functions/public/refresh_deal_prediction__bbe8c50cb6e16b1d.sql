CREATE OR REPLACE FUNCTION public.refresh_deal_prediction(_deal_id uuid)
 RETURNS deal_predictions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_calc record;
  v_deal public.deals;
  v_row public.deal_predictions;
begin
  select * into v_deal from public.deals where id = _deal_id;
  if not found then
    raise exception 'deal % nao encontrado', _deal_id;
  end if;

  select * into v_calc from public.compute_deal_prediction(_deal_id);

  insert into public.deal_predictions
    (deal_id, organization_id, user_id, win_probability, predicted_close_date, weighted_value, drivers)
  values (_deal_id, v_deal.organization_id, coalesce(v_deal.user_id, auth.uid()),
          v_calc.win_probability, v_calc.predicted_close_date, v_calc.weighted_value, v_calc.drivers)
  on conflict (deal_id) do update
    set win_probability = excluded.win_probability,
        predicted_close_date = excluded.predicted_close_date,
        weighted_value = excluded.weighted_value,
        drivers = excluded.drivers,
        computed_at = now(),
        updated_at = now()
  returning * into v_row;

  return v_row;
end;
$function$
