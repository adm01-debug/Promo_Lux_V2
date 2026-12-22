CREATE OR REPLACE FUNCTION public.capture_db_health_snapshot()
 RETURNS db_health_snapshots
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_active      INTEGER;
  v_max         INTEGER;
  v_size        BIGINT;
  v_start       TIMESTAMPTZ;
  v_prev_start  TIMESTAMPTZ;
  v_restart     BOOLEAN := false;
  v_commits     BIGINT;
  v_rollbacks   BIGINT;
  v_deadlocks   BIGINT;
  v_blks_hit    BIGINT;
  v_blks_read   BIGINT;
  v_cache       NUMERIC(5,2);
  v_longest     NUMERIC;
  v_row         public.db_health_snapshots;
BEGIN
  -- A-011/A-014: escrever snapshot de saude do banco e trabalho de cron. Antes
  -- qualquer usuario logado podia gravar linha nessa serie.
  PERFORM public.assert_service_or_platform_admin();

  SELECT count(*) INTO v_active FROM pg_stat_activity;
  v_max  := current_setting('max_connections')::int;
  v_size := pg_database_size(current_database());
  v_start := pg_postmaster_start_time();

  SELECT xact_commit, xact_rollback, deadlocks, blks_hit, blks_read
    INTO v_commits, v_rollbacks, v_deadlocks, v_blks_hit, v_blks_read
  FROM pg_stat_database WHERE datname = current_database();

  v_cache := CASE WHEN (v_blks_hit + v_blks_read) > 0
    THEN ROUND(100.0 * v_blks_hit / (v_blks_hit + v_blks_read), 2) ELSE 100 END;

  SELECT COALESCE(EXTRACT(EPOCH FROM max(now() - query_start)), 0)
    INTO v_longest
  FROM pg_stat_activity
  WHERE state = 'active' AND query NOT ILIKE '%pg_stat_activity%';

  SELECT postmaster_start INTO v_prev_start
  FROM public.db_health_snapshots
  ORDER BY captured_at DESC LIMIT 1;

  IF v_prev_start IS NOT NULL AND v_prev_start <> v_start THEN
    v_restart := true;
  END IF;

  INSERT INTO public.db_health_snapshots (
    active_connections, max_connections, connection_pct, db_size_bytes,
    postmaster_start, restart_detected, commits, rollbacks, deadlocks,
    cache_hit_ratio, longest_query_secs
  ) VALUES (
    v_active, v_max, ROUND(100.0 * v_active / NULLIF(v_max,0), 2), v_size,
    v_start, v_restart, v_commits, v_rollbacks, v_deadlocks,
    v_cache, ROUND(v_longest, 2)
  ) RETURNING * INTO v_row;

  RETURN v_row;
END;
$function$
