CREATE OR REPLACE FUNCTION public.set_org_mfa_required(p_org_id uuid, p_required boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_org_role(p_org_id, _uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da organizacao' USING ERRCODE = '42501';
  END IF;

  UPDATE public.organizations SET mfa_required = COALESCE(p_required, false) WHERE id = p_org_id;

  RETURN jsonb_build_object('enforced', COALESCE(p_required, false));
END;
$function$
