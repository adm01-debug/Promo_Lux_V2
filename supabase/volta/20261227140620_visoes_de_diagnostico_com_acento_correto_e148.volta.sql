-- Desfazer da E148 (20261227140620): as duas visoes de diagnostico voltam com o texto que estava
-- em producao ANTES da E148 (recuperado do corpo original, acima). So o texto muda; colunas,
-- filtro, security_invoker e permissoes continuam iguais. Nada e apagado.
--
-- Este arquivo precisa ficar FORA do resgate base: o resgate base recriava as visoes com o texto
-- sem acento, ou seja, reproduzia o defeito que a E148 conserta.
\set ON_ERROR_STOP on
BEGIN;
CREATE OR REPLACE VIEW v_extensions_audit AS  SELECT e.extname AS extension_name,
    n.nspname AS "current_schema",
    e.extversion AS version,
        CASE n.nspname
            WHEN 'public'::name THEN 'EM PUBLIC: candidata a migracao para extensions'::text
            WHEN 'extensions'::name THEN 'OK: ja no schema correto'::text
            ELSE 'OK: outro schema'::text
        END AS status,
        CASE e.extname
            WHEN 'uuid-ossp'::name THEN 'CRITICO: nao mover sem atualizar SET search_path em todas as funcoes SECURITY DEFINER'::text
            WHEN 'pg_trgm'::name THEN 'MOVIVEL: verificar indices GIN/GIST existentes antes'::text
            WHEN 'unaccent'::name THEN 'MOVIVEL: sem efeitos colaterais esperados'::text
            WHEN 'pgcrypto'::name THEN 'MOVIVEL: verificar chamadas a crypt(), digest()'::text
            WHEN 'pg_cron'::name THEN 'CRITICO: nao mover - cron roda como postgres superuser'::text
            ELSE 'AVALIAR individualmente'::text
        END AS migration_risk
   FROM (pg_extension e
     JOIN pg_namespace n ON ((e.extnamespace = n.oid)))
  ORDER BY
        CASE n.nspname
            WHEN 'public'::name THEN 0
            ELSE 1
        END, e.extname;
CREATE OR REPLACE VIEW v_sec_definer_anon_grants AS  SELECT n.nspname AS schema_name,
    p.proname AS function_name,
    pg_get_function_identity_arguments(p.oid) AS function_args,
    r.rolname AS grantee_role,
    'EXECUTE'::text AS privilege_type,
        CASE
            WHEN (r.rolname = 'anon'::name) THEN 'CRITICO'::text
            WHEN ((r.rolname = 'authenticated'::name) AND p.prosecdef) THEN 'REVISAR'::text
            ELSE 'OK'::text
        END AS risk_level,
    now() AS checked_at
   FROM (((pg_proc p
     JOIN pg_namespace n ON ((p.pronamespace = n.oid)))
     JOIN pg_auth_members am ON ((am.roleid = ( SELECT pg_roles.oid
           FROM pg_roles
          WHERE (pg_roles.rolname = 'anon'::name)))))
     JOIN pg_roles r ON ((r.oid = am.roleid)))
  WHERE ((p.prosecdef = true) AND (n.nspname = 'public'::name) AND has_function_privilege('anon'::name, p.oid, 'execute'::text))
  ORDER BY
        CASE
            WHEN (r.rolname = 'anon'::name) THEN 'CRITICO'::text
            WHEN ((r.rolname = 'authenticated'::name) AND p.prosecdef) THEN 'REVISAR'::text
            ELSE 'OK'::text
        END, n.nspname, p.proname;
COMMIT;CREATE OR REPLACE VIEW public.v_extensions_audit
WITH (security_invoker = true)
AS  SELECT e.extname AS extension_name,
    n.nspname AS "current_schema",
    e.extversion AS version,
        CASE n.nspname
            WHEN 'public'::name THEN '⚠️  Em public — candidata à migração para extensions'::text
            WHEN 'extensions'::name THEN '✅  Já no schema correto'::text
            ELSE '🔵  Outro schema — OK'::text
        END AS status,
        CASE e.extname
            WHEN 'uuid-ossp'::name THEN '🔴 CRÍTICO: não mover sem atualizar SET search_path em todas as funções SECURITY DEFINER'::text
            WHEN 'pg_trgm'::name THEN '🟡 Movível: verificar índices GIN/GIST existentes antes'::text
            WHEN 'unaccent'::name THEN '🟢 Movível: sem efeitos colaterais esperados'::text
            WHEN 'pgcrypto'::name THEN '🟡 Movível: verificar chamadas a crypt(), digest()'::text
            WHEN 'pg_cron'::name THEN '🔴 CRÍTICO: não mover — cron roda como postgres superuser'::text
            ELSE '🔵 Avaliar individualmente'::text
        END AS migration_risk
   FROM pg_extension e
     JOIN pg_namespace n ON e.extnamespace = n.oid
  ORDER BY (
        CASE n.nspname
            WHEN 'public'::name THEN 0
            ELSE 1
        END), e.extname;

CREATE OR REPLACE VIEW public.v_sec_definer_anon_grants
WITH (security_invoker = true)
AS  SELECT n.nspname AS schema_name,
    p.proname AS function_name,
    pg_get_function_identity_arguments(p.oid) AS function_args,
    r.rolname AS grantee_role,
    'EXECUTE'::text AS privilege_type,
        CASE
            WHEN r.rolname = 'anon'::name THEN '🔴 CRÍTICO'::text
            WHEN r.rolname = 'authenticated'::name AND p.prosecdef THEN '🟡 REVISAR'::text
            ELSE '🟢 OK'::text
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
            WHEN r.rolname = 'anon'::name THEN '🔴 CRÍTICO'::text
            WHEN r.rolname = 'authenticated'::name AND p.prosecdef THEN '🟡 REVISAR'::text
            ELSE '🟢 OK'::text
        END), n.nspname, p.proname;
