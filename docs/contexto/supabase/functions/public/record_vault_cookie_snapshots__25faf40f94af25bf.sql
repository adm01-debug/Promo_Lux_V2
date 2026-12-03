CREATE OR REPLACE FUNCTION public.record_vault_cookie_snapshots(_payload jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE inserted_count integer := 0;
BEGIN
  INSERT INTO public.vault_cookie_snapshots (servico, is_healthy, health_status, expires_at, days_until_expiry, vault_available, error_message)
  SELECT (item->>'servico')::text, NULLIF(item->>'is_healthy','')::boolean, NULLIF(item->>'health_status',''), NULLIF(item->>'expires_at','')::timestamptz, CASE WHEN NULLIF(item->>'expires_at','') IS NULL THEN NULL ELSE EXTRACT(day FROM (NULLIF(item->>'expires_at','')::timestamptz - now()))::integer END, COALESCE(NULLIF(item->>'vault_available','')::boolean, true), NULLIF(item->>'error_message','')
  FROM jsonb_array_elements(_payload) AS item;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  RETURN inserted_count;
END;
$function$
