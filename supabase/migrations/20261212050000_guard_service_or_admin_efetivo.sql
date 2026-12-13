-- ─────────────────────────────────────────────────────────────────────────────
-- Corrige `assert_service_or_admin()`: o guard centralizado era um no-op.
--
-- CAUSA: a funcao e `SECURITY DEFINER` propriedade de `postgres`. No corpo,
-- `_db_user := current_user` le quem esta executando DENTRO da funcao — e como
-- ela roda como o dono, isso e sempre `postgres`. A primeira condicao
-- (`IF _db_user IN ('postgres', ...) THEN RETURN`) portanto sempre passa e o
-- `RAISE EXCEPTION` no fim e inalcancavel. Prova em producao: usuario logado
-- comum (nao-admin) executa `purge_dead_letter`, `evaluate_partition_policies`,
-- `pg_columns_for_insert`, `pg_catalog_rls_tables` e `pg_net_health` sem erro.
--
-- Tambem lia o papel do JWT em `request.jwt.role`, que o PostgREST nao escreve
-- (o valor real fica em `request.jwt.claims` -> `role`).
--
-- FIX: identifica o chamador por `session_user` (quem abriu a conexao: `postgres`
-- no pg_cron), pelo `role` do JWT (service_role nas edge functions) e por
-- `has_role(auth.uid(),'admin')` ou admin de organizacao. Qualquer outro
-- chamador recebe 42501.
--
-- Nao altera grants, nao altera os 6 chamadores, nao muda resultado para
-- chamadores legitimos (cron, service_role, admin de plataforma, admin de org).
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.assert_service_or_admin()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $fn$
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
$fn$;

COMMENT ON FUNCTION public.assert_service_or_admin() IS
  'Guard centralizado das funcoes SECURITY DEFINER de manutencao. Permite '
  'pg_cron (session_user=postgres), edge functions (JWT role=service_role), '
  'admin de plataforma e admin de organizacao. Qualquer outro chamador recebe '
  '42501. Le session_user, nao current_user (que em SECURITY DEFINER e o dono).';