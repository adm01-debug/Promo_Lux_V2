-- ---------------------------------------------------------------------------
-- Agendamento do sync de CRM com o HubSpot (gaps enterprise, achado G6)
-- ---------------------------------------------------------------------------
-- `hubspot-sync` ja aceita o modo cron org-wide (body `{ org_id }` + header do
-- CRON_SERVICE_KEY, ver o cabecalho da funcao) e sincroniza EMPRESAS e
-- NEGOCIOS. O que faltava era o agendador: nenhuma migration citava o nome
-- (a busca em `supabase/migrations/` devolvia so comentarios) e o unico disparo
-- era o botao manual do `HubSpotPanel`. A matriz de integracoes promete
-- "cron + manual".
--
-- Fan-out por organizacao: a funcao atende uma org por requisicao, entao a
-- funcao abaixo percorre as orgs com integracao HABILITADA
-- (`org_integrations.provider='hubspot' and enabled`) e enfileira uma chamada
-- por org. Com zero clientes conectados o loop nao produz nada: agendar hoje
-- nao gera erro nem trafego, e no dia em que o cliente conectar a integracao o
-- sync passa a rodar sozinho.
--
-- Intervalo de 6 horas (minuto 25, para nao coincidir com o `sync-espelho-6h`
-- no minuto 17): o sync e push idempotente (procura por `domain` de empresa e
-- `dealname` de negocio antes de criar) e a API do HubSpot tem limite de
-- chamadas por plano — 4 varreduras por dia mantem o CRM proximo sem gastar
-- cota.
--
-- Idempotente por COMANDO, nao so por nome: remove qualquer job de `cron.job`
-- cujo comando cite `hubspot-sync` antes de agendar o nome canonico.
-- A chave e resolvida em tempo de execucao no vault, nunca versionada.
-- ---------------------------------------------------------------------------

create or replace function public.enfileirar_sync_hubspot()
returns integer
language plpgsql
security definer
set search_path = public, vault, net
as $$
declare
  v_org uuid;
  v_total integer := 0;
begin
  for v_org in
    select oi.organization_id
      from public.org_integrations oi
     where oi.provider = 'hubspot'
       and oi.enabled
     order by oi.organization_id
  loop
    perform net.http_post(
      url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/hubspot-sync',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
      ),
      body := jsonb_build_object('org_id', v_org),
      timeout_milliseconds := 60000
    );
    v_total := v_total + 1;
  end loop;
  return v_total;
end $$;

comment on function public.enfileirar_sync_hubspot() is
  'Dispara hubspot-sync uma vez por organizacao com integracao habilitada. Chamada pelo cron hubspot-sync-6h.';

revoke all on function public.enfileirar_sync_hubspot() from public;
revoke all on function public.enfileirar_sync_hubspot() from anon;
revoke all on function public.enfileirar_sync_hubspot() from authenticated;
grant execute on function public.enfileirar_sync_hubspot() to service_role;

do $$
declare
  v_job bigint;
  r record;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: hubspot-sync-6h nao agendado';
    return;
  end if;
  if not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise notice 'pg_net ausente: hubspot-sync-6h nao agendado';
    return;
  end if;
  if to_regclass('public.org_integrations') is null then
    raise notice 'org_integrations ausente: hubspot-sync-6h nao agendado';
    return;
  end if;

  for r in select jobid from cron.job where command ilike '%hubspot-sync%' loop
    perform cron.unschedule(r.jobid);
  end loop;

  v_job := cron.schedule(
    'hubspot-sync-6h',
    '25 */6 * * *',
    $job$ select public.enfileirar_sync_hubspot(); $job$
  );

  raise notice 'hubspot-sync-6h agendado (jobid %)', v_job;
end $$;