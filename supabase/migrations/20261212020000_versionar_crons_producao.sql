-- Versiona os cron jobs que existem em producao e nao estavam em nenhuma migration.
--
-- Causa: 51 jobs ativos em producao (medido 2026-12-12 em cron.job) e apenas 19 nomes
-- apareciam em supabase/migrations. Os outros 35 foram criados a mao no banco:
-- um ambiente novo (replay do zero, restauracao/DR) nascia sem retencao de logs, prune
-- de particoes, snapshots de SLA, engine de workflow e retry do webhook-dispatcher.
--
-- Conteudo: copia fiel (nome, agenda e comando) do que roda hoje. Nenhum segredo fica no
-- texto: os comandos leem a chave de vault.decrypted_secrets em tempo de execucao.
-- cron.schedule(nome, agenda, comando) faz upsert por nome, entao em producao e no-op.

DO $cron_version$
DECLARE
  v_n int := 0;
BEGIN
  -- capture-api-latency-15min
  PERFORM cron.schedule(
    'capture-api-latency-15min',
    '*/15 * * * *',
    $cmd$
SELECT public.capture_api_latency_snapshots(1);
$cmd$
  );
  v_n := v_n + 1;
  -- capture-db-health
  PERFORM cron.schedule(
    'capture-db-health',
    '*/5 * * * *',
    $cmd$
SELECT public.capture_db_health_snapshot();
$cmd$
  );
  v_n := v_n + 1;
  -- cron-http-archive-10min
  PERFORM cron.schedule(
    'cron-http-archive-10min',
    '*/10 * * * *',
    $cmd$
select public.archive_cron_http_results();
$cmd$
  );
  v_n := v_n + 1;
  -- crons-parados-horario
  PERFORM cron.schedule(
    'crons-parados-horario',
    '7 * * * *',
    $cmd$
select public.verificar_crons_parados();
$cmd$
  );
  v_n := v_n + 1;
  -- daily-campaign-logs-retention
  PERFORM cron.schedule(
    'daily-campaign-logs-retention',
    '30 3 * * *',
    $cmd$
SELECT public.prune_campaign_events(365); SELECT public.prune_email_sync_log(30);
$cmd$
  );
  v_n := v_n + 1;
  -- daily-health-checks-retention
  PERFORM cron.schedule(
    'daily-health-checks-retention',
    '45 3 * * *',
    $cmd$
SELECT public.prune_health_checks(90);
$cmd$
  );
  v_n := v_n + 1;
  -- daily-log-retention
  PERFORM cron.schedule(
    'daily-log-retention',
    '15 3 * * *',
    $cmd$
SELECT public.prune_api_request_logs(90); SELECT public.prune_audit_logs(1827); SELECT public.prune_automation_execution_logs(60);
$cmd$
  );
  v_n := v_n + 1;
  -- daily-rate-limit-retention
  PERFORM cron.schedule(
    'daily-rate-limit-retention',
    '33 3 * * *',
    $cmd$
SELECT public.prune_auth_rate_limits();
        SELECT public.prune_rate_limit_windows(7);
$cmd$
  );
  v_n := v_n + 1;
  -- evaluate-api-latency-15min
  PERFORM cron.schedule(
    'evaluate-api-latency-15min',
    '5,20,35,50 * * * *',
    $cmd$
SELECT public.evaluate_api_latency_alerts();
$cmd$
  );
  v_n := v_n + 1;
  -- evaluate-partition-policies-daily
  PERFORM cron.schedule(
    'evaluate-partition-policies-daily',
    '17 3 * * *',
    $cmd$
SELECT public.evaluate_partition_policies();
$cmd$
  );
  v_n := v_n + 1;
  -- instagram-worker-1min
  PERFORM cron.schedule(
    'instagram-worker-1min',
    '* * * * *',
    $cmd$
SELECT net.http_post(
          url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/instagram-worker',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
          ),
          body := jsonb_build_object('trigger', 'cron', 'at', now()::text)
        );
$cmd$
  );
  v_n := v_n + 1;
  -- job-exports-retencao-diaria
  PERFORM cron.schedule(
    'job-exports-retencao-diaria',
    '20 4 * * *',
    $cmd$
select net.http_post(
          url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/prune-job-exports',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
          ),
          body := jsonb_build_object('trigger', 'cron', 'retencao_dias', 90, 'at', now()::text)
        );
$cmd$
  );
  v_n := v_n + 1;
  -- org-violation-alerts-5min
  PERFORM cron.schedule(
    'org-violation-alerts-5min',
    '4-59/5 * * * *',
    $cmd$
SELECT net.http_post(
          url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/org-violation-alerts',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
          ),
          body := jsonb_build_object('trigger', 'cron', 'at', now()::text)
        );
$cmd$
  );
  v_n := v_n + 1;
  -- pg-net-snapshots-prune-weekly
  PERFORM cron.schedule(
    'pg-net-snapshots-prune-weekly',
    '0 3 * * 0',
    $cmd$
SELECT public.prune_pg_net_health_snapshots(90);
$cmd$
  );
  v_n := v_n + 1;
  -- prune-api-latency-snapshots-daily
  PERFORM cron.schedule(
    'prune-api-latency-snapshots-daily',
    '29 3 * * *',
    $cmd$
SELECT public.prune_api_latency_snapshots();
$cmd$
  );
  v_n := v_n + 1;
  -- prune-circuit-breaker-snapshots-daily
  PERFORM cron.schedule(
    'prune-circuit-breaker-snapshots-daily',
    '12 3 * * *',
    $cmd$
select public.prune_circuit_breaker_snapshots(30);
$cmd$
  );
  v_n := v_n + 1;
  -- prune-cron-job-run-details-daily
  PERFORM cron.schedule(
    'prune-cron-job-run-details-daily',
    '41 3 * * *',
    $cmd$
SELECT public.prune_cron_job_run_details(30, 20000);
$cmd$
  );
  v_n := v_n + 1;
  -- prune-db-health-snapshots-daily
  PERFORM cron.schedule(
    'prune-db-health-snapshots-daily',
    '10 3 * * *',
    $cmd$
select public.prune_db_health_snapshots(30);
$cmd$
  );
  v_n := v_n + 1;
  -- prune-dlq-health-snapshots-daily
  PERFORM cron.schedule(
    'prune-dlq-health-snapshots-daily',
    '23 3 * * *',
    $cmd$
SELECT public.prune_dlq_health_snapshots();
$cmd$
  );
  v_n := v_n + 1;
  -- prune-qa-reaper-runs-daily
  PERFORM cron.schedule(
    'prune-qa-reaper-runs-daily',
    '47 3 * * *',
    $cmd$
SELECT public.prune_qa_reaper_runs(30);
$cmd$
  );
  v_n := v_n + 1;
  -- prune-scheduled-report-runs-monthly
  PERFORM cron.schedule(
    'prune-scheduled-report-runs-monthly',
    '53 3 1 * *',
    $cmd$
SELECT public.prune_scheduled_report_runs(180);
$cmd$
  );
  v_n := v_n + 1;
  -- public-api-smoke-15min
  PERFORM cron.schedule(
    'public-api-smoke-15min',
    '2,17,32,47 * * * *',
    $cmd$
select net.http_get(
        url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/public-api/' || p,
        headers := jsonb_build_object(
          'x-api-key', (select decrypted_secret from vault.decrypted_secrets where name = 'PUBLIC_API_SMOKE_KEY')
        ),
        timeout_milliseconds := 10000
      )
      from unnest(array[
        'me',
        'companies',
        'deals',
        'events',
        'events?limit=3&action=UPDATE',
        'events?limit=3&action=INSERT',
        'stakeholders'
      ]) as p;
$cmd$
  );
  v_n := v_n + 1;
  -- public-api-warmup-15min
  PERFORM cron.schedule(
    'public-api-warmup-15min',
    '1,16,31,46 * * * *',
    $cmd$
select net.http_get(
        url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/public-api/me',
        headers := jsonb_build_object(
          'x-api-key', (select decrypted_secret from vault.decrypted_secrets where name = 'PUBLIC_API_SMOKE_KEY')
        ),
        timeout_milliseconds := 10000
      );
$cmd$
  );
  v_n := v_n + 1;
  -- purge-dead-letter-daily
  PERFORM cron.schedule(
    'purge-dead-letter-daily',
    '17 3 * * *',
    $cmd$
SELECT public.purge_dead_letter();
$cmd$
  );
  v_n := v_n + 1;
  -- reap-stuck-campaign-messages
  PERFORM cron.schedule(
    'reap-stuck-campaign-messages',
    '*/5 * * * *',
    $cmd$
SELECT public.reap_stuck_campaign_messages(3600);
$cmd$
  );
  v_n := v_n + 1;
  -- reap-stuck-queue-tasks
  PERFORM cron.schedule(
    'reap-stuck-queue-tasks',
    '* * * * *',
    $cmd$
SELECT public.reap_stuck_queue_tasks(900);
$cmd$
  );
  v_n := v_n + 1;
  -- reenfileirar-enriquecimento-diario
  PERFORM cron.schedule(
    'reenfileirar-enriquecimento-diario',
    '32 4 * * *',
    $cmd$
select public.reenfileirar_enriquecimento(90, 200);
$cmd$
  );
  v_n := v_n + 1;
  -- refresh-scores-daily
  PERFORM cron.schedule(
    'refresh-scores-daily',
    '23 5 * * *',
    $cmd$
do $body$
  declare r record;
  begin
    for r in select id from public.organizations loop
      begin
        perform public.refresh_org_scores(r.id);
      exception when others then
        -- uma org com dado ruim nao pode parar o recalculo das demais
        raise warning 'refresh_org_scores falhou para %: %', r.id, sqlerrm;
      end;
    end loop;
  end;
  $body$;
$cmd$
  );
  v_n := v_n + 1;
  -- round18-capture-dlq-snapshots-10m
  PERFORM cron.schedule(
    'round18-capture-dlq-snapshots-10m',
    '*/10 * * * *',
    $cmd$
SELECT public.capture_dlq_health_snapshots();
$cmd$
  );
  v_n := v_n + 1;
  -- round19-web-scrape-regression-1h
  PERFORM cron.schedule(
    'round19-web-scrape-regression-1h',
    '7 * * * *',
    $cmd$
SELECT * FROM public.fn_web_scrape_regression_check();
$cmd$
  );
  v_n := v_n + 1;
  -- send-scheduled-reports-hourly
  PERFORM cron.schedule(
    'send-scheduled-reports-hourly',
    '7 * * * *',
    $cmd$
SELECT net.http_post(
          url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/send-scheduled-reports',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
          ),
          body := jsonb_build_object('trigger', 'cron', 'at', now()::text)
        );
$cmd$
  );
  v_n := v_n + 1;
  -- sla-snapshot-daily
  PERFORM cron.schedule(
    'sla-snapshot-daily',
    '0 3 * * *',
    $cmd$
SELECT public.capture_sla_snapshot(24);
$cmd$
  );
  v_n := v_n + 1;
  -- sync-espelho-6h
  PERFORM cron.schedule(
    'sync-espelho-6h',
    '17 */6 * * *',
    $cmd$
select net.http_post(
      url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/sync-espelho',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        -- `apikey` e `Authorization` juntos: e o padrao dos outros 47 crons do
        -- repo. SÃ³ o Bearer faz o gateway recusar antes de chegar na function.
        'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 120000
    );
$cmd$
  );
  v_n := v_n + 1;
  -- webhook-dispatcher-1min
  PERFORM cron.schedule(
    'webhook-dispatcher-1min',
    '* * * * *',
    $cmd$
select net.http_post(
            url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/webhook-dispatcher',
            headers := jsonb_build_object(
              'Content-Type', 'application/json',
              'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
              'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
            ),
            body := jsonb_build_object('trigger', 'cron', 'at', now()),
            timeout_milliseconds := 60000
          );
$cmd$
  );
  v_n := v_n + 1;
  -- workflow-engine-scheduled-30min
  PERFORM cron.schedule(
    'workflow-engine-scheduled-30min',
    '13,43 * * * *',
    $cmd$
select net.http_post(
        url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/workflow-engine?action=run-scheduled&limit=5',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
        ),
        body := jsonb_build_object('trigger', 'cron', 'at', now()),
        timeout_milliseconds := 120000
      );
$cmd$
  );
  v_n := v_n + 1;
  RAISE NOTICE 'crons versionados: %', v_n;
END
$cron_version$;
