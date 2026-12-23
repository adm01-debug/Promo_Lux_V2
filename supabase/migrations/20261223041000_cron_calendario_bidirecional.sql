-- ---------------------------------------------------------------------------
-- G8 / R3.6: varredura recorrente da agenda (Google Calendar / Outlook)
-- ---------------------------------------------------------------------------
-- Sem cron o vinculo so andava quando alguem apertava o botao. A agenda muda
-- dos dois lados sem ninguem abrir o LUX: o usuario arrasta o evento no celular
-- e espera ver a data mudada aqui.
--
-- Roda a cada 30 min. O custo e uma varredura de `deal_tasks` alteradas nos
-- ultimos 30 dias por organizacao com conta de e-mail conectada; a funcao sai
-- cedo quando nao ha conta. Nao agenda nada se faltar pg_cron, pg_net, Vault,
-- a tabela de vinculo ou a de contas -- job quebrado em `cron.job` e pior do
-- que job ausente.

do $$
declare
  v_job bigint;
  r record;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: calendar-sync-30min nao agendado';
    return;
  end if;
  if not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise notice 'pg_net ausente: calendar-sync-30min nao agendado';
    return;
  end if;
  if not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'schema vault ausente: calendar-sync-30min nao agendado';
    return;
  end if;
  if to_regclass('public.deal_task_calendar_links') is null
     or to_regclass('public.email_accounts') is null
     or to_regclass('public.deal_tasks') is null then
    raise notice 'tabelas do calendario ausentes: calendar-sync-30min nao agendado';
    return;
  end if;
  if not exists (
    select 1 from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'
  ) then
    raise notice 'secret SUPABASE_SERVICE_ROLE_KEY ausente: calendar-sync-30min nao agendado';
    return;
  end if;

  for r in select jobid from cron.job
           where jobname = 'calendar-sync-30min'
              or command ilike '%calendar-sync%' loop
    perform cron.unschedule(r.jobid);
  end loop;
  begin
    perform cron.unschedule('calendar-sync-30min');
  exception
    when others then
      null;
  end;

  v_job := cron.schedule(
    'calendar-sync-30min',
    '*/30 * * * *',
    $cron$
    with orgs as (
      -- So organizacao que tem conta de e-mail conectada tem agenda para
      -- sincronizar; as outras gerariam chamada que sai sem fazer nada.
      select distinct organization_id
      from public.email_accounts
      where active
    ), chamadas as (
      select net.http_post(
        url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/calendar-sync',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
        ),
        body := jsonb_build_object(
          'action', 'both',
          'organization_id', organization_id,
          'limit', 50
        ),
        timeout_milliseconds := 120000
      ) as req
      from orgs
    )
    select count(*) from chamadas;
    $cron$
  );

  raise notice 'calendar-sync-30min agendado (job %)', v_job;
end
$$;
