CREATE OR REPLACE FUNCTION public.refresh_org_scores(_org_id uuid)
 RETURNS TABLE(leads_atualizados integer, deals_atualizados integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_leads int := 0;
  v_deals int := 0;
  r record;
begin
  -- Gate: cron/service_role entra sem uid. Admin de sistema passa pelo guard
  -- central; usuario comum so mexe na propria org e se for admin dela.
  if auth.uid() is not null and not public.has_org_role(_org_id, auth.uid(), 'admin') then
    perform public.assert_service_or_admin();
  end if;

  for r in select id from public.stakeholders
           where organization_id = _org_id loop
    perform public.refresh_lead_score(r.id);
    v_leads := v_leads + 1;
  end loop;

  for r in select id from public.deals
           where organization_id = _org_id and deleted_at is null loop
    perform public.refresh_deal_prediction(r.id);
    v_deals := v_deals + 1;
  end loop;

  return query select v_leads, v_deals;
end;
$function$
