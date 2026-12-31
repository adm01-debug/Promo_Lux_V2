CREATE OR REPLACE FUNCTION public.admin_conceder_papel_global(p_user_id uuid, p_role app_role)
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
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'usuario inexistente' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  SELECT p_user_id, p_role
   WHERE NOT EXISTS (
     SELECT 1 FROM public.user_roles WHERE user_id = p_user_id AND role = p_role
   );

  RETURN jsonb_build_object('user_id', p_user_id, 'role', p_role::text, 'granted', true);
END;
$function$
