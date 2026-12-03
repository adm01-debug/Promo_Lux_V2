CREATE OR REPLACE FUNCTION public.assert_service_or_admin()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _jwt_role  text;
  _db_user   text;
  _caller_id uuid;
BEGIN
  -- Ler contexto de execu��o
  _jwt_role  := current_setting('request.jwt.role', true);   -- '' quando n�o h� JWT
  _db_user   := current_user;                                  -- 'postgres' em cron
  _caller_id := auth.uid();                                    -- NULL sem JWT

  -- ?? Permitir: superusers do sistema (pg_cron, migrations, restore) ????????
  IF _db_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                   'supabase_storage_admin', 'supabase_realtime_admin') THEN
    RETURN;
  END IF;

  -- ?? Permitir: Edge Functions com service_role key ?????????????????????????
  IF _jwt_role = 'service_role' THEN
    RETURN;
  END IF;

  -- ?? Permitir: usu�rios autenticados com papel admin em qualquer org ???????
  -- has_org_role(org_id, user_id, min_role) verifica hierarquia de papel.
  -- Aqui usamos a fun��o existente has_role() que verifica papel global se existir,
  -- ou fallback para verifica��o direta na tabela organization_members.
  IF _caller_id IS NOT NULL THEN
    -- Verificar se o usu�rio � admin em pelo menos uma organiza��o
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

  -- ?? Negar tudo o mais ????????????????????????????????????????????????????
  RAISE EXCEPTION 'Proibido: requer service_role ou papel admin na organiza��o (jwt.role=%, db_user=%, uid=%)',
    COALESCE(_jwt_role, 'NULL'),
    _db_user,
    COALESCE(_caller_id::text, 'NULL')
    USING ERRCODE = '42501';  -- insufficient_privilege
END;
$function$
