CREATE OR REPLACE FUNCTION public.org_mfa_policy(p_org_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _enforced boolean := false;
  _is_member boolean := false;
  _is_admin boolean := false;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT COALESCE(o.mfa_required, false) INTO _enforced
  FROM public.organizations o WHERE o.id = p_org_id;

  _is_member := public.is_org_member(p_org_id, _uid);
  IF _is_member THEN
    _is_admin := public.has_org_role(p_org_id, _uid, 'admin'::public.app_role);
  END IF;

  RETURN jsonb_build_object(
    'enforced', COALESCE(_enforced, false),
    'is_member', _is_member,
    'is_admin', _is_admin
  );
END;
$function$
