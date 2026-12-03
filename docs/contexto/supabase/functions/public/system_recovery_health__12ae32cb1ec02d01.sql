CREATE OR REPLACE FUNCTION public.system_recovery_health()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE v_result jsonb; v_scrape bigint; v_web bigint; v_dlq_l bigint; v_dlq_w bigint; v_pgnet timestamptz; v_dbh timestamptz;
BEGIN
  SELECT count(*) INTO v_scrape FROM public.scrape_queue WHERE status='queued';
  SELECT count(*) INTO v_web FROM public.web_scrape_queue WHERE status='queued';
  SELECT count(*) INTO v_dlq_l FROM public.scrape_dead_letter WHERE replayed_at IS NULL;
  SELECT count(*) INTO v_dlq_w FROM public.web_scrape_dead_letter WHERE replayed_at IS NULL;
  SELECT max(captured_at) INTO v_pgnet FROM public.pg_net_health_snapshots;
  SELECT max(captured_at) INTO v_dbh FROM public.db_health_snapshots;
  v_result := jsonb_build_object('generated_at',now(),'queues',jsonb_build_object('scrape_backlog',v_scrape,'web_scrape_backlog',v_web,'dlq_legacy_pending',v_dlq_l,'dlq_web_pending',v_dlq_w),'snapshots',jsonb_build_object('pg_net_last',v_pgnet,'db_health_last',v_dbh));
  RETURN v_result;
END;
$function$
