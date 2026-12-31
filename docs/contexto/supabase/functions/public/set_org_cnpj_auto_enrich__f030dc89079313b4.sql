CREATE OR REPLACE FUNCTION public.set_org_cnpj_auto_enrich(p_org_id uuid, p_enabled boolean)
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

  UPDATE public.organizations
     SET cnpj_auto_enrich_enabled = COALESCE(p_enabled, true),
         updated_at = now()
   WHERE id = p_org_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'organizacao inexistente' USING ERRCODE = 'P0002';
  END IF;

  RETURN jsonb_build_object('enabled', COALESCE(p_enabled, true), 'can_manage', true);
END;
$function$
