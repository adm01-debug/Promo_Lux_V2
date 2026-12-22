CREATE OR REPLACE FUNCTION public.org_cnpj_auto_enrich(p_org_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _enabled boolean;
  _is_member boolean := false;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  _is_member := public.is_org_member(p_org_id, _uid);
  IF NOT _is_member THEN
    RAISE EXCEPTION 'sem acesso a esta organizacao' USING ERRCODE = '42501';
  END IF;

  SELECT o.cnpj_auto_enrich_enabled INTO _enabled
  FROM public.organizations o WHERE o.id = p_org_id;

  RETURN jsonb_build_object(
    'enabled', COALESCE(_enabled, true),
    'can_manage', public.has_org_role(p_org_id, _uid, 'admin'::public.app_role)
  );
END;
$function$
