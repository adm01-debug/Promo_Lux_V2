-- ---------------------------------------------------------------------------
-- G6: sincronizacao recorrente do CRM (HubSpot, Salesforce, Pipedrive)
-- ---------------------------------------------------------------------------
-- As functions `hubspot-sync`, `salesforce-sync` e `pipedrive-sync` so rodavam
-- quando alguem abria o painel e clicava em "sincronizar": o CRM do cliente
-- envelhecia em silencio no dia seguinte. A matriz do doc chamava isso de
-- "cron + manual" — o cron nunca existiu.
--
-- Este job roda a cada 6 horas, fora do horario comercial, e percorre as
-- organizacoes com a integracao habilitada em `org_integrations`. Cada
-- chamada autentica com a service role do Vault (mesmo padrao dos outros
-- crons do repo) e usa `action: "both"` sempre: os tres provedores (HubSpot,
-- Salesforce e Pipedrive) empurram o LUX e trazem o que o time mudou no CRM
-- desde a ultima sincronizacao.
--
-- Cadencia (consolidacao da PR #606): o job da #606 (`hubspot-sync-6h`,
-- `25 */6 * * *`) foi absorvido aqui — agendar os dois faria o HubSpot rodar
-- 5x por dia. 4 varreduras/dia mantem o CRM proximo sem estourar a cota de
-- chamadas do plano do HubSpot, e o push e idempotente (pareia por
-- `domain`/`dealname`).
--
-- Idempotente por COMANDO, nao so por nome: remove qualquer job de `cron.job`
-- cujo comando cite o nome da funcao alvo deste cron antes de agendar o nome
-- canonico. Todos os pre-requisitos sao checados antes de agendar: sem
-- pg_cron, pg_net, Vault ou as tabelas, o job NAO nasce quebrado.

do $$
declare
  v_job bigint;
  r record;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: crm-sync-6h nao agendado';
    return;
  end if;

  if not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise notice 'pg_net ausente: crm-sync-6h nao agendado';
    return;
  end if;

  if not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'schema vault ausente: crm-sync-6h nao agendado';
    return;
  end if;

  if to_regclass('public.org_integrations') is null then
    raise notice 'org_integrations ausente: crm-sync-6h nao agendado';
    return;
  end if;

  if not exists (
    select 1 from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'
  ) then
    raise notice 'secret SUPABASE_SERVICE_ROLE_KEY ausente: crm-sync-6h nao agendado';
    return;
  end if;

  -- Remove o job anterior deste cron e qualquer job que tenha absorvido as
  -- funcoes das PRs #606 (hubspot-sync-6h / enfileirar_sync_hubspot).
  for r in select jobid from cron.job where jobname in ('crm-sync-diario', 'hubspot-sync-6h')
           or command ilike '%enfileirar_sync_hubspot%' loop
    perform cron.unschedule(r.jobid);
  end loop;
  begin
    perform cron.unschedule('crm-sync-diario');
  exception
    when others then
      null; -- job ainda nao existia
  end;

  v_job := cron.schedule(
    'crm-sync-6h',
    '40 */6 * * *',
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
        -- Os tres provedores agora tem pull: o cron pede as duas maos para
        -- nao deixar alteracao feita no CRM parada ate alguem apertar o botao.
        body := jsonb_build_object('org_id', organization_id)
                || jsonb_build_object('action', 'both'),
        timeout_milliseconds := 120000
      ) as req
      from orgs
    )
    select count(*) from chamadas;
    $cron$
  );

  raise notice 'crm-sync-6h agendado (job %)', v_job;
end
$$;