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
  PERFORM public.exigir_aal2_admin();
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
$function$
