CREATE OR REPLACE FUNCTION public.record_places_api_call(_organization_id uuid, _tier text, _calls integer DEFAULT 1)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_month DATE:=date_trunc('month',now())::date; v_cost NUMERIC;
BEGIN
  IF _organization_id IS NULL OR _tier NOT IN ('essentials','pro','enterprise') THEN RAISE EXCEPTION 'params inválidos'; END IF;
  v_cost:=CASE _tier WHEN 'essentials' THEN 32.0 WHEN 'pro' THEN 40.0 WHEN 'enterprise' THEN 50.0 END;
  INSERT INTO public.places_api_usage AS u (organization_id,month,calls_essentials,calls_pro,calls_enterprise,estimated_cost_usd,last_call_at)
  VALUES (_organization_id,v_month,CASE WHEN _tier='essentials' THEN _calls ELSE 0 END,CASE WHEN _tier='pro' THEN _calls ELSE 0 END,CASE WHEN _tier='enterprise' THEN _calls ELSE 0 END,(_calls::numeric/1000.0)*v_cost,now())
  ON CONFLICT (organization_id,month) DO UPDATE SET calls_essentials=u.calls_essentials+EXCLUDED.calls_essentials,calls_pro=u.calls_pro+EXCLUDED.calls_pro,calls_enterprise=u.calls_enterprise+EXCLUDED.calls_enterprise,estimated_cost_usd=u.estimated_cost_usd+EXCLUDED.estimated_cost_usd,last_call_at=now(),updated_at=now();
END;
$function$
