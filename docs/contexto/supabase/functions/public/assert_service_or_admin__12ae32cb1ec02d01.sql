CREATE OR REPLACE FUNCTION public.assert_service_or_admin()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _login     text := session_user;
  _raw       text;
  _claims    jsonb;
  _jwt_role  text;
  _caller_id uuid := auth.uid();
BEGIN
  -- pg_cron, migrations e restore abrem conexao direta como superusuario.
  IF _login IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                'supabase_storage_admin', 'supabase_realtime_admin',
                'service_role') THEN
    RETURN;
  END IF;

  -- Edge functions usam a service_role key; o PostgREST publica o papel em
  -- request.jwt.claims. O cast e protegido porque podem existir contextos sem
  -- JWT ou com claims malformadas.
  _raw := nullif(current_setting('request.jwt.claims', true), '');
  IF _raw IS NOT NULL THEN
    BEGIN
      _claims := _raw::jsonb;
    EXCEPTION WHEN others THEN
      _claims := NULL;
    END;
  END IF;
  _jwt_role := coalesce(_claims ->> 'role',
                        nullif(current_setting('request.jwt.role', true), ''));
  IF _jwt_role = 'service_role' THEN
    RETURN;
  END IF;

  -- Usuario logado: admin de plataforma ou admin de alguma organizacao.
  IF _caller_id IS NOT NULL THEN
    IF public.has_role(_caller_id, 'admin'::public.app_role) THEN
      RETURN;
    END IF;
    IF EXISTS (
      SELECT 1
        FROM public.organization_members om
       WHERE om.user_id = _caller_id
         AND om.role::text = 'admin'
         AND om.deleted_at IS NULL
    ) THEN
      RETURN;
    END IF;
  END IF;

  RAISE EXCEPTION
    'Proibido: requer service_role ou papel admin (login=%, jwt.role=%, uid=%)',
    coalesce(_login, 'NULL'),
    coalesce(_jwt_role, 'NULL'),
    coalesce(_caller_id::text, 'NULL')
    USING ERRCODE = '42501';
END;
$function$
