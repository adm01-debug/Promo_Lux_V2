CREATE OR REPLACE FUNCTION public.admin_mfa_policy()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _enforced boolean;
  _is_admin boolean;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT COALESCE(
    (SELECT f.is_enabled FROM public.feature_flags f WHERE f.flag_key = 'require_admin_mfa'),
    false
  ) INTO _enforced;

  SELECT (
    public.has_role(_uid, 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = _uid AND m.role = 'admin'::public.app_role
        -- A-015: ex-admin nao e admin.
        AND m.deleted_at IS NULL
        AND m.scim_active
    )
  ) INTO _is_admin;

  RETURN jsonb_build_object(
    'enforced', _enforced,
    'is_admin', _is_admin,
    'enrollment_required', (_enforced AND _is_admin)
  );
END;
$function$
