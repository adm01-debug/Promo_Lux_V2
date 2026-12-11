-- ============================================================
-- purge_dead_letter: escopo por organizacao (multi-tenant)
-- ============================================================
-- Defeito corrigido: a funcao e SECURITY DEFINER, esta liberada para
-- `authenticated` e apagava `scrape_dead_letter` de TODAS as organizacoes.
-- O unico controle era `PERFORM public.assert_service_or_admin()`, que e
-- INEFETIVO: aquela guarda e SECURITY DEFINER owned by postgres e decide por
-- `current_user`, que dentro dela e sempre 'postgres' -> retorna sem negar.
-- Efeito: qualquer usuario autenticado de qualquer tenant purgava dados de
-- todos os tenants.
--
-- Correcao: o DELETE passa a ser limitado as organizacoes do chamador.
-- Cron/service_role continuam purgando globalmente (rodam como postgres ou
-- com claim service_role). Assinatura preservada; idempotente.
-- ============================================================

CREATE OR REPLACE FUNCTION public.purge_dead_letter(
  _replayed_retention_days integer,
  _stale_retention_days   integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_replayed      integer := 0;
  v_stale         integer := 0;
  v_is_privileged boolean := false;
  v_orgs          uuid[];
BEGIN
  -- service_role via PostgREST publica a claim em request.jwt.claims;
  -- cron/migration rodam como um dos papeis de sistema (session_user real).
  v_is_privileged :=
       coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '') = 'service_role'
    OR coalesce(current_setting('request.jwt.role', true), '') = 'service_role'
    OR session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                        'supabase_storage_admin', 'supabase_realtime_admin');

  IF NOT v_is_privileged THEN
    SELECT array_agg(om.organization_id) INTO v_orgs
    FROM public.organization_members om
    WHERE om.user_id = auth.uid()
      AND om.deleted_at IS NULL;

    IF v_orgs IS NULL THEN
      RAISE EXCEPTION 'Proibido: purge_dead_letter requer vinculo com organizacao ou service_role'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  WITH del AS (
    DELETE FROM public.scrape_dead_letter
    WHERE replayed_at IS NOT NULL
      AND replayed_at < now() - make_interval(days => GREATEST(_replayed_retention_days, 1))
      AND (v_is_privileged OR organization_id = ANY (v_orgs))
    RETURNING 1
  )
  SELECT count(*) INTO v_replayed FROM del;

  WITH del AS (
    DELETE FROM public.scrape_dead_letter
    WHERE replayed_at IS NULL
      AND failed_at < now() - make_interval(days => GREATEST(_stale_retention_days, 1))
      AND (v_is_privileged OR organization_id = ANY (v_orgs))
    RETURNING 1
  )
  SELECT count(*) INTO v_stale FROM del;

  RETURN v_replayed + v_stale;
END;
$$;

COMMENT ON FUNCTION public.purge_dead_letter(integer, integer) IS
  'Purga dead letters antigas; escopo limitado as organizacoes do chamador (service_role/cron = global).';

REVOKE EXECUTE ON FUNCTION public.purge_dead_letter(integer, integer) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.purge_dead_letter(integer, integer) TO authenticated, service_role;