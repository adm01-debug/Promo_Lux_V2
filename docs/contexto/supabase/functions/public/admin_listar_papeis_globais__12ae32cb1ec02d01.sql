CREATE OR REPLACE FUNCTION public.admin_listar_papeis_globais()
 RETURNS TABLE(user_id uuid, email text, roles text[])
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT ur.user_id,
         u.email::text,
         array_agg(ur.role::text ORDER BY ur.role::text)
    FROM public.user_roles ur
    LEFT JOIN auth.users u ON u.id = ur.user_id
   GROUP BY ur.user_id, u.email
   ORDER BY u.email NULLS LAST;
END;
$function$
