-- ---------------------------------------------------------------------------
-- G6: sincronizacao recorrente do CRM (HubSpot, Salesforce, Pipedrive)
-- ---------------------------------------------------------------------------
-- As functions `hubspot-sync`, `salesforce-sync` e `pipedrive-sync` so rodavam
-- quando alguem abria o painel e clicava em "sincronizar": o CRM do cliente
-- envelhecia em silencio no dia seguinte. A matriz do doc chamava isso de
-- "cron + manual" — o cron nunca existiu.
--
-- Este job roda 1x por dia, fora do horario comercial, e percorre as
-- organizacoes com a integracao habilitada em `org_integrations`. Cada
-- chamada autentica com a service role do Vault (mesmo padrao dos outros
-- crons do repo) e usa `action: "both"` quando a function suporta o pull
-- (hoje, HubSpot): empurra o LUX e traz o que o time mudou no CRM.
--
-- Idempotente pelo nome do job. Todos os pre-requisitos sao checados antes de
-- agendar: sem pg_cron, sem Vault ou sem as tabelas, o job NAO nasce quebrado.

do $$
declare
  v_job bigint;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: crm-sync-diario nao agendado';
    return;
  end if;

  if not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'schema vault ausente: crm-sync-diario nao agendado';
    return;
  end if;

  if to_regclass('public.org_integrations') is null then
    raise notice 'org_integrations ausente: crm-sync-diario nao agendado';
    return;
  end if;

  if not exists (
    select 1 from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'
  ) then
    raise notice 'secret SUPABASE_SERVICE_ROLE_KEY ausente: crm-sync-diario nao agendado';
    return;
  end if;

  begin
    perform cron.unschedule('crm-sync-diario');
  exception
    when others then
      null; -- job ainda nao existia
  end;

  v_job := cron.schedule(
    'crm-sync-diario',
    '40 6 * * *',
    $cron$
    with orgs as (
      select distinct organization_id, provider
      from public.org_integrations
      where enabled
        and provider in ('hubspot', 'salesforce', 'pipedrive')
    ), chamadas as (
      select net.http_post(
        url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/' ||
               (case provider
                  when 'hubspot' then 'hubspot-sync'
                  when 'salesforce' then 'salesforce-sync'
                  else 'pipedrive-sync'
                end),
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
        ),
        body := jsonb_build_object('org_id', organization_id)
                || case when provider = 'hubspot'
                        then jsonb_build_object('action', 'both')
                        else '{}'::jsonb
                   end,
        timeout_milliseconds := 120000
      ) as req
      from orgs
    )
    select count(*) from chamadas;
    $cron$
  );

  raise notice 'crm-sync-diario agendado (job %)', v_job;
end
$$;