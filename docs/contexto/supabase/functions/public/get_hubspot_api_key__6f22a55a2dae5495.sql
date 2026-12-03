CREATE OR REPLACE FUNCTION public.get_hubspot_api_key(p_org_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _key text;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    IF _uid IS NULL THEN
      RAISE EXCEPTION 'Nao autenticado' USING ERRCODE = '28000';
    END IF;
    IF NOT public.has_org_role(p_org_id, _uid, 'admin') THEN
      RAISE EXCEPTION 'Somente administradores da organizacao leem a chave do HubSpot'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT i.config ->> 'api_key' INTO _key
  FROM public.org_integrations i
  WHERE i.organization_id = p_org_id
    AND i.provider = 'hubspot'
    AND i.enabled = true;

  RETURN _key;
END;
$function$
