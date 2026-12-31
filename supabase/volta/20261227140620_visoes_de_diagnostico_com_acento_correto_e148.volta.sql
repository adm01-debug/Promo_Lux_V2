-- Desfazer da E148 (20261227140620): as duas visoes de diagnostico voltam com o texto que estava
-- em producao ANTES da E148, isto e, com os acentos e simbolos corrompidos que a E148 conserta.
-- So o texto muda; schema public, colunas, filtro, security_invoker e permissoes nao mudam.
--
-- Os textos foram extraidos com pg_get_viewdef (formato canonico do proprio Postgres) para nao
-- depender de caractere digitado a mao: a primeira versao desta volta trocava o hifen em
-- 'Em public - candidata' e 'nao mover - cron' por intercalacao errada.
\set ON_ERROR_STOP on
BEGIN;

CREATE OR REPLACE VIEW public.v_extensions_audit
WITH (security_invoker = true) AS
 SELECT e.extname AS extension_name,
    n.nspname AS "current_schema",
    e.extversion AS version,
        CASE n.nspname
            WHEN 'public'::name THEN '??  Em public - candidata � migra��o para extensions'::text
            WHEN 'extensions'::name THEN '?  J� no schema correto'::text
            ELSE '??  Outro schema - OK'::text
        END AS status,
        CASE e.extname
            WHEN 'uuid-ossp'::name THEN '?? CR�TICO: n�o mover sem atualizar SET search_path em todas as fun��es SECURITY DEFINER'::text
            WHEN 'pg_trgm'::name THEN '?? Mov�vel: verificar �ndices GIN/GIST existentes antes'::text
            WHEN 'unaccent'::name THEN '?? Mov�vel: sem efeitos colaterais esperados'::text
            WHEN 'pgcrypto'::name THEN '?? Mov�vel: verificar chamadas a crypt(), digest()'::text
            WHEN 'pg_cron'::name THEN '?? CR�TICO: n�o mover - cron roda como postgres superuser'::text
            ELSE '?? Avaliar individualmente'::text
        END AS migration_risk
   FROM pg_extension e
     JOIN pg_namespace n ON e.extnamespace = n.oid
  ORDER BY (
        CASE n.nspname
            WHEN 'public'::name THEN 0
            ELSE 1
        END), e.extname;

CREATE OR REPLACE VIEW public.v_sec_definer_anon_grants
WITH (security_invoker = true) AS
 SELECT n.nspname AS schema_name,
    p.proname AS function_name,
    pg_get_function_identity_arguments(p.oid) AS function_args,
    r.rolname AS grantee_role,
    'EXECUTE'::text AS privilege_type,
        CASE
            WHEN r.rolname = 'anon'::name THEN '?? CR�TICO'::text
            WHEN r.rolname = 'authenticated'::name AND p.prosecdef THEN '?? REVISAR'::text
            ELSE '?? OK'::text
        END AS risk_level,
    now() AS checked_at
   FROM pg_proc p
     JOIN pg_namespace n ON p.pronamespace = n.oid
     JOIN pg_auth_members am ON am.roleid = (( SELECT pg_roles.oid
           FROM pg_roles
          WHERE pg_roles.rolname = 'anon'::name))
     JOIN pg_roles r ON r.oid = am.roleid
  WHERE p.prosecdef = true AND n.nspname = 'public'::name AND has_function_privilege('anon'::name, p.oid, 'execute'::text)
  ORDER BY (
        CASE
            WHEN r.rolname = 'anon'::name THEN '?? CR�TICO'::text
            WHEN r.rolname = 'authenticated'::name AND p.prosecdef THEN '?? REVISAR'::text
            ELSE '?? OK'::text
        END), n.nspname, p.proname;

COMMIT;
