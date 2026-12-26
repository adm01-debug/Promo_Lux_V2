-- =============================================================================
-- E010 / A-014: 5 rotinas de plataforma deixam de aceitar admin de organizacao
-- -----------------------------------------------------------------------------
-- Causa: `assert_service_or_admin()` aceita 'admin' de QUALQUER organizacao, e
-- estas 5 funcoes olham a instalacao inteira (rede/cron de todas as empresas,
-- estrutura do banco, particionamento). Passam a usar a trava estrita
-- `assert_service_or_platform_admin()`: service_role, cron/migration ou
-- `has_role(uid,'admin')`.
--
-- Ficam como estao (admin de organizacao e legitimo e o escopo ja e por
-- organizacao): reprocessamento (`replay_*_dead_letter_batch`) e LGPD
-- (`erase_subject_data`, `process_due_account_deletions`).
--
-- Corpos identicos aos de producao (retrato de 2026-12-26); muda so a trava.
-- CREATE OR REPLACE preserva os grants.
--
-- Rollback: recriar as mesmas 5 funcoes trocando
-- `assert_service_or_platform_admin()` por `assert_service_or_admin()`.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.cron_http_resumo(p_horas integer DEFAULT 24)
 RETURNS TABLE(jobname text, chamadas bigint, falhas bigint, timeouts bigint, ultimo_status integer, ultimo_erro text, ultima_chamada timestamp with time zone, ultima_falha timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  -- 1 h a 7 dias: acima disso não há dado (o arquivo poda em 7 dias).
  v_horas integer := least(greatest(coalesce(p_horas, 24), 1), 168);
  v_desde timestamptz;
BEGIN
  PERFORM public.assert_service_or_platform_admin();
  v_desde := now() - make_interval(hours => v_horas);

  RETURN QUERY
  WITH janela AS (
    SELECT a.jobname,
           a.status_code,
           a.timed_out,
           a.error_msg,
           a.response_created,
           (a.status_code IS NULL OR a.status_code >= 400 OR a.timed_out) AS falhou
      FROM public.cron_http_archive a
     WHERE a.response_created >= v_desde
  )
  SELECT COALESCE(j.jobname, '(sem rotina)')::text,
         COUNT(*)::bigint,
         COUNT(*) FILTER (WHERE j.falhou)::bigint,
         COUNT(*) FILTER (WHERE j.timed_out)::bigint,
         (ARRAY_AGG(j.status_code ORDER BY j.response_created DESC))[1],
         (ARRAY_AGG(j.error_msg ORDER BY j.response_created DESC)
            FILTER (WHERE j.error_msg IS NOT NULL))[1],
         MAX(j.response_created),
         MAX(j.response_created) FILTER (WHERE j.falhou)
    FROM janela j
   GROUP BY COALESCE(j.jobname, '(sem rotina)')
   ORDER BY COUNT(*) FILTER (WHERE j.falhou) DESC, COUNT(*) DESC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.evaluate_partition_policies()
 RETURNS TABLE(table_name text, live_rows bigint, total_bytes bigint, breached boolean, advisory_created boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_pol public.partition_policies; v_rows bigint; v_bytes bigint;
  v_breach boolean; v_recent timestamptz; v_created boolean; v_reco text; v_admin uuid;
BEGIN
  -- Camada 2 da 20261206120000: guard centralizado no lugar do padrao fragil.
  PERFORM public.assert_service_or_platform_admin();
  FOR v_pol IN SELECT * FROM public.partition_policies WHERE enabled = true LOOP
    IF to_regclass('public.' || v_pol.table_name) IS NULL THEN CONTINUE; END IF;
    SELECT COALESCE(s.n_live_tup, 0) INTO v_rows FROM pg_stat_user_tables s WHERE s.schemaname = 'public' AND s.relname = v_pol.table_name;
    v_rows := COALESCE(v_rows, 0); v_bytes := pg_total_relation_size(('public.' || v_pol.table_name)::regclass);
    v_breach := (v_rows >= v_pol.threshold_rows) OR (v_bytes >= v_pol.threshold_bytes); v_created := false;
    IF v_breach THEN
      SELECT max(a.created_at) INTO v_recent FROM public.partition_advisories a WHERE a.table_name = v_pol.table_name;
      IF v_recent IS NULL OR v_recent < now() - make_interval(hours => v_pol.cooldown_hours) THEN
        INSERT INTO public.partition_advisories (policy_id, table_name, live_rows, total_bytes, threshold_rows, threshold_bytes, breached_rows, breached_bytes, recommendation)
        VALUES (v_pol.id, v_pol.table_name, v_rows, v_bytes, v_pol.threshold_rows, v_pol.threshold_bytes, v_rows >= v_pol.threshold_rows, v_bytes >= v_pol.threshold_bytes, format('Tabela "%s" atingiu %s linhas.', v_pol.table_name, v_rows));
        -- A-032: sem organization_id o INSERT quebra no cron (NOT NULL + default
        -- que depende de usuario logado) e o aviso de particionamento some.
        FOR v_admin IN
          SELECT ur.user_id, public.organizacao_para_aviso(ur.user_id) AS organization_id
          FROM public.user_roles ur WHERE ur.role = 'admin'
        LOOP
          CONTINUE WHEN v_admin.organization_id IS NULL;
          INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata)
          VALUES (v_admin.user_id, v_admin.organization_id, 'system', 'Particionamento recomendado', format('Tabela "%s" ultrapassou o limite.', v_pol.table_name), jsonb_build_object('table', v_pol.table_name, 'live_rows', v_rows, 'total_bytes', v_bytes));
        END LOOP;
        v_created := true;
      END IF;
    END IF;
    table_name := v_pol.table_name; live_rows := v_rows; total_bytes := v_bytes; breached := v_breach; advisory_created := v_created; RETURN NEXT;
  END LOOP;
END;
$function$;

CREATE OR REPLACE FUNCTION public.pg_catalog_rls_tables()
 RETURNS TABLE(table_name text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$ BEGIN PERFORM public.assert_service_or_platform_admin(); RETURN QUERY SELECT c.relname::text FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity=true ORDER BY c.relname; END; $function$;

CREATE OR REPLACE FUNCTION public.pg_columns_for_insert(_table_name text)
 RETURNS TABLE(column_name text, data_type text, udt_name text, is_nullable boolean, has_default boolean, column_default text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$ BEGIN PERFORM public.assert_service_or_platform_admin(); RETURN QUERY SELECT c.column_name::text, c.data_type::text, c.udt_name::text, (c.is_nullable='YES') AS is_nullable, (c.column_default IS NOT NULL) AS has_default, c.column_default::text FROM information_schema.columns c WHERE c.table_schema='public' AND c.table_name=_table_name ORDER BY c.ordinal_position; END; $function$;

CREATE OR REPLACE FUNCTION public.pg_net_health(_window_hours integer DEFAULT 24)
 RETURNS TABLE(total_requests bigint, error_count bigint, error_rate_pct numeric, p95_latency_ms numeric, backlog_pending bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'net', 'pg_catalog'
AS $function$
DECLARE
  v_total BIGINT := 0; v_errors BIGINT := 0; v_p95 NUMERIC := NULL; v_backlog BIGINT := 0;
BEGIN
  PERFORM public.assert_service_or_platform_admin();
  BEGIN
    EXECUTE format($q$SELECT count(*), count(*) FILTER (WHERE status_code IS NULL OR status_code >= 500), NULL FROM net._http_response WHERE created >= now() - ($1 || ' hours')::interval$q$) INTO v_total, v_errors, v_p95 USING _window_hours;
  EXCEPTION WHEN OTHERS THEN v_total := 0; v_errors := 0; v_p95 := NULL; END;
  BEGIN EXECUTE 'SELECT count(*) FROM net.http_request_queue' INTO v_backlog; EXCEPTION WHEN OTHERS THEN v_backlog := 0; END;
  RETURN QUERY SELECT v_total, v_errors, CASE WHEN v_total > 0 THEN ROUND(100.0 * v_errors / v_total, 2) ELSE 0::numeric END, v_p95, v_backlog;
END;
$function$;

COMMENT ON FUNCTION public.cron_http_resumo(integer) IS
  'Resumo por rotina das chamadas HTTP do cron nas ultimas p_horas (1..168), para a tela de Monitoramento. Requer service_role ou administrador da plataforma.';
