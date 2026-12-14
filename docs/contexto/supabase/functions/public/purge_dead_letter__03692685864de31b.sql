CREATE OR REPLACE FUNCTION public.purge_dead_letter(_replayed_retention_days integer DEFAULT 30, _stale_retention_days integer DEFAULT 90)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
