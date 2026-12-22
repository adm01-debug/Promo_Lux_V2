CREATE OR REPLACE FUNCTION public.chamada_de_servico()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _login    text := session_user;
  _raw      text;
  _claims   jsonb;
  _jwt_role text;
BEGIN
  -- pg_cron, migrations e restore abrem conexao direta como superusuario.
  IF _login IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                'supabase_storage_admin', 'supabase_realtime_admin',
                'service_role') THEN
    RETURN true;
  END IF;

  -- Edge functions usam a service_role key; o PostgREST publica o papel em
  -- request.jwt.claims. O cast e protegido: pode nao haver JWT, ou vir torto.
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

  -- coalesce obrigatorio: sem claim de papel isso seria NULL, e um `IF NOT
  -- chamada_de_servico() AND NOT ...` com NULL nao dispara o portao — o buraco
  -- voltaria calado.
  RETURN coalesce(_jwt_role = 'service_role', false);
END;
$function$
