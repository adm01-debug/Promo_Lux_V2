CREATE OR REPLACE FUNCTION public.assert_service_or_platform_admin()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _caller_id uuid := auth.uid();
BEGIN
  IF public.chamada_de_servico() THEN
    RETURN;
  END IF;

  IF _caller_id IS NOT NULL
     AND public.has_role(_caller_id, 'admin'::public.app_role) THEN
    RETURN;
  END IF;

  -- Fecha por padrao: a checagem manual antiga, espalhada em 13 funcoes,
  -- so reclamava quando havia usuario, entao chamada sem usuario passava.
  -- Aqui nao passa.
  RAISE EXCEPTION 'Proibido: requer service_role ou administrador da plataforma (login=%, uid=%)',
    coalesce(session_user, 'NULL'), coalesce(_caller_id::text, 'NULL')
    USING ERRCODE = '42501';
END;
$function$
