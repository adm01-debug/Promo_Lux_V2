CREATE OR REPLACE FUNCTION public.admin_apagar_novidade(p_id uuid)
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
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.changelog_entries WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'novidade inexistente' USING ERRCODE = 'P0002';
  END IF;

  RETURN jsonb_build_object('id', p_id, 'deleted', true);
END;
$function$
