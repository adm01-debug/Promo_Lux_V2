-- Fecha o vazamento entre clientes da pagina publica de status (etapa 068 do
-- plano de QA).
--
-- O QUE VAZAVA: `public.get_public_status()` e `security definer` e tem EXECUTE
-- para `anon` (20261122210000_status_page.sql:166-168). A RLS de
-- `public.incidents` ("Members view incidents" com `is_org_member`) nao se
-- aplica dentro de uma funcao `security definer`, entao o bloco de incidentes
-- devolvia `title` e `body` -- texto livre escrito pelos clientes -- de TODAS as
-- organizacoes, para qualquer visitante da rota publica `/status`.
--
-- COMO FICA: incidente passa a ter marca explicita de divulgacao
-- (`is_public`), default `false`. A RPC publica devolve somente
-- `is_public = true`; todo incidente que ja existe continua interno, porque o
-- default nao reclassifica nada. Ligar a marca exige papel de admin da propria
-- organizacao, verificado no banco pelo trigger abaixo (a UI tambem esconde o
-- interruptor, mas interface nao e controle de acesso).
--
-- O QUE CONTINUA PUBLICO, DE PROPOSITO: o bloco `components` e a
-- `get_public_uptime()` agregam `public.automation_execution_logs` sem filtro de
-- organizacao. Isso e intencional: sao agregados DA PLATAFORMA (nome tecnico do
-- componente -- o `source`, que e nome de edge function/worker --, contagem de
-- execucoes, contagem de falhas e carimbo da ultima execucao). Nenhum campo
-- carrega dimensao de cliente: nem `organization_id`, nem nome de empresa, nem
-- lead, nem contato, nem texto digitado por usuario. Uma pagina de status existe
-- para publicar exatamente esse estado consolidado; o que nao pode sair dela e
-- dado de cliente, e isso e o que esta migration corta.

alter table public.incidents
  add column if not exists is_public boolean not null default false;

comment on column public.incidents.is_public is
  'Divulgar este incidente na pagina publica /status. Default false: incidente e '
  'interno ate um admin da organizacao decidir publicar. Lido por '
  'public.get_public_status(); escrita protegida pelo trigger '
  'trg_incidents_is_public_admin.';

-- A consulta publica filtra por is_public + deleted_at e ordena por started_at.
create index if not exists idx_incidents_public
  on public.incidents(started_at desc)
  where is_public and deleted_at is null;

-- -------------------------------------------------------------------------
-- Quem pode publicar: so admin da propria organizacao.
--
-- As policies de UPDATE/INSERT de `incidents` liberam qualquer membro
-- (`is_org_member`), e RLS nao sabe comparar OLD com NEW -- um `with check` que
-- exigisse admin sempre que `is_public` fosse true quebraria o botao "Resolver"
-- de um membro comum num incidente ja publicado. O trigger olha a MUDANCA da
-- coluna, entao membro comum continua editando incidente interno e publicado,
-- mas nao liga nem desliga a divulgacao.
--
-- Security invoker de proposito: `has_org_role` ja e security definer e precisa
-- avaliar o papel de quem chamou. Chamada por `service_role` (edge functions) ou
-- por `postgres` (migration/replay) passa direto -- nao existe auth.uid() ali.
-- -------------------------------------------------------------------------
create or replace function public.enforce_incident_public_admin()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.is_public, false) = false then
      return new;
    end if;
  elsif coalesce(new.is_public, false) = coalesce(old.is_public, false) then
    return new;
  end if;

  if current_user <> 'authenticated' then
    return new;
  end if;

  if auth.uid() is null
     or not public.has_org_role(new.organization_id, auth.uid(), 'admin') then
    raise exception
      'Apenas admin da organizacao pode divulgar um incidente na pagina publica de status'
      using errcode = '42501';
  end if;

  return new;
end;
$function$;

comment on function public.enforce_incident_public_admin() is
  'Exige papel de admin da propria organizacao para ligar/desligar incidents.is_public.';

drop trigger if exists trg_incidents_is_public_admin on public.incidents;
create trigger trg_incidents_is_public_admin
  before insert or update of is_public on public.incidents
  for each row execute function public.enforce_incident_public_admin();

-- -------------------------------------------------------------------------
-- RPC publica: identica a anterior, exceto o filtro `is_public` no bloco de
-- incidentes. Componentes e agregados seguem sendo de plataforma (ver cabecalho).
-- -------------------------------------------------------------------------
create or replace function public.get_public_status()
returns jsonb
language sql
security definer
set search_path = public
stable
as $function$
  with comps as (
    select
      source as component,
      count(*) filter (where created_at >= now() - interval '24 hours') as events_24h,
      count(*) filter (
        where status in ('failed','dead') and created_at >= now() - interval '24 hours'
      ) as failures_24h,
      max(created_at) as last_event_at
    from public.automation_execution_logs
    where created_at >= now() - interval '7 days'
    group by source
  ),
  ranked as (
    select
      component,
      events_24h,
      failures_24h,
      last_event_at,
      case
        when events_24h = 0 then 'unknown'
        when failures_24h = 0 then 'operational'
        when failures_24h::numeric / nullif(events_24h, 0) < 0.1 then 'degraded'
        else 'outage'
      end as state
    from comps
  )
  select jsonb_build_object(
    'generated_at', now(),
    'overall', coalesce((
      select case
        when count(*) filter (where state = 'outage') > 0 then 'outage'
        when count(*) filter (where state = 'degraded') > 0 then 'degraded'
        when count(*) = 0 then 'unknown'
        else 'operational'
      end
      from ranked
    ), 'unknown'),
    'components', coalesce((
      select jsonb_agg(jsonb_build_object(
        'component', component,
        'state', state,
        'events_24h', events_24h,
        'failures_24h', failures_24h,
        'last_event_at', last_event_at
      ) order by component)
      from ranked
    ), '[]'::jsonb),
    'incidents', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id,
        'title', i.title,
        'impact', i.impact,
        'status', i.status,
        'components', i.components,
        'body', i.body,
        'started_at', i.started_at,
        'resolved_at', i.resolved_at
      ) order by i.started_at desc)
      from (
        select *
        from public.incidents
        where deleted_at is null
          and is_public
          and started_at >= now() - interval '30 days'
        order by started_at desc
        limit 20
      ) i
    ), '[]'::jsonb)
  );
$function$;

comment on function public.get_public_status() is
  'Snapshot da pagina publica /status (EXECUTE para anon). Incidentes: somente '
  'is_public = true. Componentes/contagens: agregado de plataforma a partir de '
  'automation_execution_logs, sem dimensao de organizacao ou dado de cliente.';

comment on function public.get_public_uptime(integer) is
  'Uptime diario da pagina publica /status (EXECUTE para anon). Agregado de '
  'plataforma a partir de automation_execution_logs: execucoes, falhas e '
  'percentual por dia, sem dimensao de organizacao ou dado de cliente.';

-- Reafirma o contrato de acesso (create or replace preserva ACL; isto e para
-- replay limpo).
REVOKE ALL ON public.incidents FROM anon;
GRANT EXECUTE ON FUNCTION public.get_public_status() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_uptime(integer) TO anon, authenticated;
