CREATE OR REPLACE FUNCTION public.admin_revogar_papel_global(p_user_id uuid, p_role app_role)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _admins integer;
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;

  IF p_role = 'admin'::public.app_role THEN
    IF p_user_id = _uid THEN
      RAISE EXCEPTION 'nao e possivel revogar o proprio papel de administrador'
        USING ERRCODE = '42501';
    END IF;
    -- A trava só vale quando o alvo é de fato administrador: revogar `admin` de
    -- quem não tem o papel é inócuo e não deve virar erro de "ficaria sem
    -- administrador".
    IF EXISTS (
      SELECT 1 FROM public.user_roles
       WHERE user_id = p_user_id AND role = 'admin'::public.app_role
    ) THEN
      SELECT count(*) INTO _admins FROM public.user_roles WHERE role = 'admin'::public.app_role;
      IF _admins <= 1 THEN
        RAISE EXCEPTION 'a plataforma ficaria sem administrador' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  DELETE FROM public.user_roles WHERE user_id = p_user_id AND role = p_role;

  RETURN jsonb_build_object('user_id', p_user_id, 'role', p_role::text, 'granted', false);
END;
$function$
