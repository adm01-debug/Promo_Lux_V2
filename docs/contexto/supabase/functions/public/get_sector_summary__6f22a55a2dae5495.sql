CREATE OR REPLACE FUNCTION public.get_sector_summary(p_org_id uuid)
 RETURNS TABLE(sector text, count bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_login     text := session_user;
  v_raw       text;
  v_claims    jsonb;
  v_jwt_role  text;
  v_de_sistema boolean := false;
BEGIN
  -- Quem chama de servidor passa: cron e migration abrem conexao direta como
  -- superusuario; a edge `ai-agent` usa a chave service_role e o PostgREST
  -- publica o papel em request.jwt.claims. Mesmo criterio de
  -- public.assert_service_or_admin (20261212050000) -- `session_user`, nunca
  -- `current_user`, que em SECURITY DEFINER e sempre o dono da funcao.
  IF v_login IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                 'supabase_storage_admin', 'supabase_realtime_admin',
                 'service_role') THEN
    v_de_sistema := true;
  ELSE
    v_raw := nullif(current_setting('request.jwt.claims', true), '');
    IF v_raw IS NOT NULL THEN
      BEGIN
        v_claims := v_raw::jsonb;
      EXCEPTION WHEN others THEN
        v_claims := NULL;
      END;
    END IF;
    v_jwt_role := coalesce(v_claims ->> 'role',
                           nullif(current_setting('request.jwt.role', true), ''));
    v_de_sistema := (v_jwt_role = 'service_role');
  END IF;

  IF NOT v_de_sistema AND NOT EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_id = p_org_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Acesso negado à organização' USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(c.sector, 'Outros') AS sector,
    COUNT(*) AS count
  FROM public.companies c
  WHERE c.organization_id = p_org_id
    AND c.deleted_at IS NULL
  GROUP BY COALESCE(c.sector, 'Outros')
  ORDER BY count DESC;
END;
$function$
