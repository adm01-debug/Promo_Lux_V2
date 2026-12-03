CREATE OR REPLACE FUNCTION public.get_my_ip_status()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _org_id uuid;
  _ip text;
  _enabled boolean;
  _total int;
BEGIN
  SELECT organization_id INTO _org_id
  FROM public.organization_members WHERE user_id = auth.uid() LIMIT 1;
  IF _org_id IS NULL THEN
    RETURN jsonb_build_object('allowed', true, 'enabled', false, 'ip', null, 'rules', 0);
  END IF;

  SELECT COALESCE(last_known_ip, ''), ip_allowlist_enabled INTO _ip, _enabled
  FROM public.organizations WHERE id = _org_id;
  SELECT count(*) INTO _total FROM public.ip_allowlist WHERE organization_id = _org_id;

  RETURN jsonb_build_object(
    'allowed', public.is_ip_allowed(_org_id, NULLIF(_ip, '')),
    'enabled', COALESCE(_enabled, false),
    'ip', NULLIF(_ip, ''),
    'rules', _total
  );
END;
$function$
