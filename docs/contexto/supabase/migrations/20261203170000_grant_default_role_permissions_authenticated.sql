-- O revoke em massa de 20260713105447 (REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA
-- public FROM anon, authenticated, PUBLIC) nao reconcedeu default_role_permissions,
-- embora src/hooks/useRolePermissions.ts:102 a chame por supabase.rpc para o
-- botao "Restaurar padrao". Desde entao o botao responde "permission denied for
-- function default_role_permissions". O guard de grants mediu a divergencia em
-- 2026-12-03 (scripts/sql/authenticated-required.txt).
--
-- A funcao e immutable e devolve apenas a matriz estatica de papeis: sem dado de
-- organizacao, sem tenant. Nao precisa de SECURITY DEFINER nem de anon.
REVOKE ALL ON FUNCTION public.default_role_permissions() FROM PUBLIC, anon

GRANT EXECUTE ON FUNCTION public.default_role_permissions() TO authenticated, service_role
