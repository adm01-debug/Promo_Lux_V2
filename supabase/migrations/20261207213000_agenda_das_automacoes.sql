-- ============================================================================
-- Agenda das automacoes que chamam Edge Functions
--
-- Problema que isto fecha: os 19 jobs que disparam Edge Functions existiam
-- apenas em `cron.job`, em producao. `grep -rl "net.http_post"
-- supabase/migrations/` devolvia 0 arquivos, entao um banco recriado a partir
-- do repositorio subia sem NENHUMA automacao rodando - fila de scraping,
-- disparo de campanha, polling de e-mail, alertas, watchdog - e sem sintoma
-- nenhum no app, so o tempo passando sem nada acontecer.
--
-- Gerado a partir de `cron.job` de producao em 2026-12-07 e versionado com o
-- comando identico ao que estava rodando. A chave e lida do Vault em tempo de
-- execucao (`SUPABASE_SERVICE_ROLE_KEY`): nenhum segredo fica neste arquivo.
--
-- `cron.unschedule` antes de cada `cron.schedule` deixa o arquivo
-- reexecutavel: rodar de novo nao duplica nem falha por nome existente.
--
-- Fora daqui, de proposito: os jobs que sao so SQL (retencao, snapshots)
-- ja estao versionados em outras migrations; e os 2 jobs desativados
-- (`campaign-dispatch-every-10min`, `round18-dlq-alerts-15m`) sao restos de
-- rename, substituidos por `campaign-dispatch-10min` e `dlq-alerts-15min`.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- campaign-dispatch-10min -> campaign-dispatch ('*/10 * * * *')
SELECT cron.unschedule('campaign-dispatch-10min') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'campaign-dispatch-10min'
);
SELECT cron.schedule(
  'campaign-dispatch-10min',
  '*/10 * * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/campaign-dispatch',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:=concat('{"time":"',now(),'"}')::jsonb);
  $job$
);

-- circuit-breaker-alerts-every-5min -> circuit-breaker-alerts ('*/5 * * * *')
SELECT cron.unschedule('circuit-breaker-alerts-every-5min') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'circuit-breaker-alerts-every-5min'
);
SELECT cron.schedule(
  'circuit-breaker-alerts-every-5min',
  '*/5 * * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/circuit-breaker-alerts',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:=jsonb_build_object('scheduled_at',now()));
  $job$
);

-- cnpj-enrich-worker-every-2min -> cnpj-enrich-worker ('*/2 * * * *')
SELECT cron.unschedule('cnpj-enrich-worker-every-2min') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'cnpj-enrich-worker-every-2min'
);
SELECT cron.schedule(
  'cnpj-enrich-worker-every-2min',
  '*/2 * * * *',
  $job$
    SELECT net.http_post(
              url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/cnpj-enrich-worker',
              headers := jsonb_build_object(
                'Content-Type', 'application/json',
                'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
                'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
              ),
              body := jsonb_build_object('trigger','cron','at',now())
            );
  $job$
);

-- dlq-alerts-15min -> dlq-alerts ('*/15 * * * *')
SELECT cron.unschedule('dlq-alerts-15min') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'dlq-alerts-15min'
);
SELECT cron.schedule(
  'dlq-alerts-15min',
  '*/15 * * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/dlq-alerts',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:='{}'::jsonb);
  $job$
);

-- email-poll-replies-5min -> email-poll-replies ('*/5 * * * *')
SELECT cron.unschedule('email-poll-replies-5min') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'email-poll-replies-5min'
);
SELECT cron.schedule(
  'email-poll-replies-5min',
  '*/5 * * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/email-poll-replies',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:=concat('{"time":"',now(),'"}')::jsonb);
  $job$
);

-- instagram-worker-1min -> instagram-worker ('* * * * *')
SELECT cron.unschedule('instagram-worker-1min') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'instagram-worker-1min'
);
SELECT cron.schedule(
  'instagram-worker-1min',
  '* * * * *',
  $job$
    SELECT net.http_post(
          url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/instagram-worker',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
          ),
          body := jsonb_build_object('trigger', 'cron', 'at', now()::text)
        );
  $job$
);

-- job-exports-retencao-diaria -> prune-job-exports ('20 4 * * *')
SELECT cron.unschedule('job-exports-retencao-diaria') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'job-exports-retencao-diaria'
);
SELECT cron.schedule(
  'job-exports-retencao-diaria',
  '20 4 * * *',
  $job$
    select net.http_post(
          url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/prune-job-exports',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
          ),
          body := jsonb_build_object('trigger', 'cron', 'retencao_dias', 90, 'at', now()::text)
        );
  $job$
);

-- org-violation-alerts-5min -> org-violation-alerts ('4-59/5 * * * *')
SELECT cron.unschedule('org-violation-alerts-5min') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'org-violation-alerts-5min'
);
SELECT cron.schedule(
  'org-violation-alerts-5min',
  '4-59/5 * * * *',
  $job$
    SELECT net.http_post(
          url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/org-violation-alerts',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
          ),
          body := jsonb_build_object('trigger', 'cron', 'at', now()::text)
        );
  $job$
);

-- pg-net-watchdog-30m -> pg-net-watchdog ('*/30 * * * *')
SELECT cron.unschedule('pg-net-watchdog-30m') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'pg-net-watchdog-30m'
);
SELECT cron.schedule(
  'pg-net-watchdog-30m',
  '*/30 * * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/pg-net-watchdog',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:=jsonb_build_object('trigger','cron','ts',now()));
  $job$
);

-- process-scrape-queue -> scrape-queue-worker ('* * * * *')
SELECT cron.unschedule('process-scrape-queue') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'process-scrape-queue'
);
SELECT cron.schedule(
  'process-scrape-queue',
  '* * * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/scrape-queue-worker',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:=concat('{"ts":"',now(),'"}')::jsonb);
  $job$
);

-- purge-soft-deleted-daily -> purge-soft-deleted ('0 3 * * *')
SELECT cron.unschedule('purge-soft-deleted-daily') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'purge-soft-deleted-daily'
);
SELECT cron.schedule(
  'purge-soft-deleted-daily',
  '0 3 * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/purge-soft-deleted',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:=concat('{"time":"',now(),'"}')::jsonb);
  $job$
);

-- reaper-alerts-30min -> reaper-alerts ('*/30 * * * *')
SELECT cron.unschedule('reaper-alerts-30min') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'reaper-alerts-30min'
);
SELECT cron.schedule(
  'reaper-alerts-30min',
  '*/30 * * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/reaper-alerts',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:='{}'::jsonb);
  $job$
);

-- retry-policy-tuner-daily -> retry-policy-tuner ('0 3 * * *')
SELECT cron.unschedule('retry-policy-tuner-daily') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'retry-policy-tuner-daily'
);
SELECT cron.schedule(
  'retry-policy-tuner-daily',
  '0 3 * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/retry-policy-tuner',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:='{}'::jsonb);
  $job$
);

-- send-scheduled-reports-hourly -> send-scheduled-reports ('7 * * * *')
SELECT cron.unschedule('send-scheduled-reports-hourly') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'send-scheduled-reports-hourly'
);
SELECT cron.schedule(
  'send-scheduled-reports-hourly',
  '7 * * * *',
  $job$
    SELECT net.http_post(
          url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/send-scheduled-reports',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
          ),
          body := jsonb_build_object('trigger', 'cron', 'at', now()::text)
        );
  $job$
);

-- sla-alerts-hourly -> sla-alerts ('7 * * * *')
SELECT cron.unschedule('sla-alerts-hourly') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'sla-alerts-hourly'
);
SELECT cron.schedule(
  'sla-alerts-hourly',
  '7 * * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/sla-alerts',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:=concat('{"time":"',now(),'"}')::jsonb);
  $job$
);

-- sla-auto-tune-daily -> sla-auto-tune ('20 4 * * *')
SELECT cron.unschedule('sla-auto-tune-daily') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'sla-auto-tune-daily'
);
SELECT cron.schedule(
  'sla-auto-tune-daily',
  '20 4 * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/sla-auto-tune',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:=concat('{"hours":168,"min_drift_pct":20,"at":"',now(),'"}')::jsonb);
  $job$
);

-- vault-cookie-health-daily -> vault-cookie-health ('0 9 * * *')
SELECT cron.unschedule('vault-cookie-health-daily') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'vault-cookie-health-daily'
);
SELECT cron.schedule(
  'vault-cookie-health-daily',
  '0 9 * * *',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/vault-cookie-health',headers:=jsonb_build_object('Content-Type','application/json','apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')),body:=jsonb_build_object('trigger','cron','scheduled_at',now()::text));
  $job$
);

-- web-scrape-worker-30s -> web-scrape-worker ('30 seconds')
SELECT cron.unschedule('web-scrape-worker-30s') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'web-scrape-worker-30s'
);
SELECT cron.schedule(
  'web-scrape-worker-30s',
  '30 seconds',
  $job$
    SELECT net.http_post(url:='https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/web-scrape-worker',headers:=('{"Content-Type":"application/json"}'::jsonb || jsonb_build_object('apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'), 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'))),body:='{}'::jsonb);
  $job$
);

-- webhook-dispatcher-1min -> webhook-dispatcher ('* * * * *')
SELECT cron.unschedule('webhook-dispatcher-1min') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'webhook-dispatcher-1min'
);
SELECT cron.schedule(
  'webhook-dispatcher-1min',
  '* * * * *',
  $job$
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
  $job$
);

COMMENT ON EXTENSION pg_cron IS 'Agenda das automacoes versionada em 20261207213000_agenda_das_automacoes.sql';
