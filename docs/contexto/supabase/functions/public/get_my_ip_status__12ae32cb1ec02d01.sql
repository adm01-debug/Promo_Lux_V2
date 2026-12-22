CREATE OR REPLACE FUNCTION public.get_my_ip_status()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _org_id uuid;
  _ip text;
  _enabled boolean;
  _total int;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('allowed', true, 'enabled', false, 'ip', null, 'rules', 0);
  END IF;

  SELECT organization_id, last_known_ip INTO _org_id, _ip
  FROM public.organization_members
  WHERE user_id = _uid
    -- A-015: vinculo morto nao define a organizacao desta tela.
    AND deleted_at IS NULL
    AND scim_active
  LIMIT 1;
  IF _org_id IS NULL THEN
    RETURN jsonb_build_object('allowed', true, 'enabled', false, 'ip', null, 'rules', 0);
  END IF;

  IF _ip IS NULL THEN
    SELECT last_known_ip INTO _ip FROM public.organizations WHERE id = _org_id;
  END IF;

  SELECT COALESCE(ip_allowlist_enabled, false) INTO _enabled
  FROM public.organizations WHERE id = _org_id;
  SELECT count(*) INTO _total FROM public.ip_allowlist WHERE organization_id = _org_id;

  RETURN jsonb_build_object(
    'allowed', public.is_ip_allowed(_org_id, _ip),
    'enabled', COALESCE(_enabled, false),
    'ip', _ip,
    'rules', _total
  );
END;
$function$
