-- ---------------------------------------------------------------------------
-- H10 (cron) — agenda o runner do stream de auditoria a cada 5 minutos.
--
-- O runner (supabase/functions/audit-stream-runner) em modo cron varre ate 50
-- streams ativos, busca os eventos novos mascarados por `audit_stream_fetch`,
-- envia ao endpoint do cliente e so avanca o cursor quando a resposta e 2xx.
--
-- Mesmo gate de autenticacao dos outros crons do projeto: a chave de service
-- role sai do vault e vai nos headers `apikey`/`Authorization`. Sem pg_cron,
-- vault ou net.http_post (banco de replay/preview) o bloco apenas avisa.
-- Idempotente: drop dos jobs homonimos antes de recriar.
-- ---------------------------------------------------------------------------
do $$
declare
  v_job bigint;
  v_existe boolean;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: audit-stream-runner-5min nao agendado aqui';
    return;
  end if;

  if not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'schema vault ausente: audit-stream-runner-5min nao agendado aqui';
    return;
  end if;

  if not exists (
    select 1 from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'
  ) then
    raise notice 'secret SUPABASE_SERVICE_ROLE_KEY ausente: audit-stream-runner-5min nao agendado aqui';
    return;
  end if;

  if not exists (
    select 1 from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'net' and p.proname = 'http_post'
  ) then
    raise notice 'net.http_post ausente: audit-stream-runner-5min nao agendado aqui';
    return;
  end if;

  for v_job in
    select jobid from cron.job
     where jobname = 'audit-stream-runner-5min'
        or command ilike '%audit-stream-runner%'
  loop
    perform cron.unschedule(v_job);
  end loop;

  v_job := cron.schedule(
    'audit-stream-runner-5min',
    '*/5 * * * *',
    $job$
      select net.http_post(
        url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/audit-stream-runner',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
        ),
        body := jsonb_build_object('trigger', 'cron', 'at', now()),
        timeout_milliseconds := 120000
      );
    $job$
  );

  select exists (
    select 1 from cron.job
     where jobid = v_job
       and jobname = 'audit-stream-runner-5min'
       and active
  ) into v_existe;

  if not v_existe then
    raise exception 'audit-stream-runner-5min nao ficou ativo (jobid %)', v_job;
  end if;

  raise notice 'audit-stream-runner-5min ativo (jobid %)', v_job;
end $$
