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
  v_privileged boolean;
begin
  -- service_role publica a claim em request.jwt.claims; cron e migration abrem
  -- conexao como um dos papeis de sistema (session_user real).
  v_privileged :=
       coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role'
    OR coalesce(nullif(current_setting('request.jwt.role', true), ''), '') = 'service_role'
    OR session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                        'supabase_storage_admin', 'supabase_realtime_admin')
    OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin'::public.app_role));

  -- GUARD: nao troque por current_user. Em SECURITY DEFINER current_user e o dono da
  -- funcao, nao quem chamou -- foi esse o defeito do guard central ate a #535.
  IF NOT v_privileged THEN
    IF auth.uid() IS NULL
       OR NOT EXISTS (
         SELECT 1 FROM public.organization_members om
          WHERE om.organization_id = _org_id
            AND om.user_id = auth.uid()
            AND om.deleted_at IS NULL
       ) THEN
      RAISE EXCEPTION 'Proibido: refresh_org_scores exige vinculo com a organizacao ou service_role'
        USING ERRCODE = '42501';
    END IF;
  END IF;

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
