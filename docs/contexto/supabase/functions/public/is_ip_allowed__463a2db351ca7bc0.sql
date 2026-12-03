CREATE OR REPLACE FUNCTION public.is_ip_allowed(_org_id uuid, _ip text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _enabled boolean;
  _total int;
  _allowed boolean;
BEGIN
  SELECT ip_allowlist_enabled INTO _enabled FROM public.organizations WHERE id = _org_id;
  IF NOT COALESCE(_enabled, false) THEN RETURN true; END IF;
  SELECT count(*) INTO _total FROM public.ip_allowlist WHERE organization_id = _org_id;
  IF _total = 0 THEN RETURN true; END IF;
  SELECT EXISTS (
    SELECT 1 FROM public.ip_allowlist
    WHERE organization_id = _org_id AND public.ip_in_cidr(_ip, cidr)
  ) INTO _allowed;
  RETURN COALESCE(_allowed, false);
END;
$function$
