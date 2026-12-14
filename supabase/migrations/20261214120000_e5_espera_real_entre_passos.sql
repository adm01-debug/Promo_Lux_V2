-- ---------------------------------------------------------------------------
-- E5 — espera real entre os passos do workflow
-- ---------------------------------------------------------------------------
-- MEDIDO NO REPO (`supabase/functions/_shared/workflow-steps.ts`, doc do
-- modulo, linhas 12-14): o passo `wait` do editor so registrava a duracao no
-- run e o passo seguinte rodava na hora. Quem configurava "esperar 3 dias
-- entre o e-mail 1 e o e-mail 2" nao tinha espera nenhuma — a feature existia
-- na tela e nao existia no motor.
--
-- Desenho: a edge function nao sobrevive a uma pausa longa, entao a espera tem
-- que ser DURAVEL no banco. O motor grava `waiting_until` + `paused_step_index`
-- + `remaining_steps` (ja com a substituicao de variaveis feita, senao o run
-- retomado perderia os e-mails montados na primeira metade) e encerra. O cron
-- `workflow-engine-1min` chama `?action=resume`, que retoma na hora marcada e
-- segue reaproveitando o mesmo run — e nao um segundo run, que colidiria com
-- `uq_workflow_runs_one_active`.
--
-- Idempotente: colunas com `if not exists`, check recriado, funcao com
-- `create or replace` e cron com drop antes de criar. O cron aborta em producao
-- se o job nao existir ao fim do bloco, e nas PRE-CONDICOES apenas avisa (banco
-- de replay/preview nao tem pg_cron, vault ou net.http_post).
-- ---------------------------------------------------------------------------

alter table public.workflow_runs
  add column if not exists waiting_until timestamptz,
  add column if not exists paused_step_index integer,
  add column if not exists paused_reason text,
  add column if not exists remaining_steps jsonb,
  add column if not exists paused_company_ids jsonb,
  add column if not exists paused_condition_false boolean default false,
  add column if not exists paused_variables jsonb default '{}'::jsonb;

comment on column public.workflow_runs.waiting_until is
  'E5: instante em que o run pausado num passo `wait` pode ser retomado; null = nao pausado.';
comment on column public.workflow_runs.paused_step_index is
  'E5: indice (em results.steps) do passo `wait` que pausou o run.';
comment on column public.workflow_runs.remaining_steps is
  'E5: passos ainda nao executados, ja com as variaveis resolvidas, para a retomada nao depender de recalcular.';

alter table public.workflow_runs
  drop constraint if exists workflow_runs_status_check;

alter table public.workflow_runs
  add constraint workflow_runs_status_check
  check (status = any (array[
    'pending'::text, 'queued'::text, 'running'::text, 'paused'::text,
    'completed'::text, 'failed'::text, 'cancelled'::text
  ]));

-- Eventos da pausa e da retomada entram no vocabulario do trail append-only.
alter table public.workflow_run_events
  drop constraint if exists workflow_run_events_type_check;

alter table public.workflow_run_events
  add constraint workflow_run_events_type_check
  check (event_type = any (array[
    'run_claimed'::text, 'step_started'::text, 'step_completed'::text,
    'step_failed'::text, 'run_completed'::text, 'run_failed'::text,
    'run_paused'::text, 'run_resumed'::text
  ]));

create index if not exists idx_workflow_runs_waiting_until
  on public.workflow_runs (waiting_until)
  where status = 'paused' and waiting_until is not null;

-- ---------------------------------------------------------------------------
-- Retomada: o cron entrega uma pausa vencida a um unico chamador.
-- O `for update skip locked` evita que dois ticks do cron peguem o mesmo run;
-- o `locked_until` existente seria de outro trabalhador (o run pausado nao tem
-- lease ativo, o motor libera ao pausar).
-- ---------------------------------------------------------------------------
create or replace function public.claim_paused_workflow_run(_worker_id text)
returns table (
  run_id uuid,
  workflow_id uuid,
  organization_id uuid,
  user_id uuid,
  paused_step_index integer,
  remaining_steps jsonb,
  paused_company_ids jsonb,
  paused_condition_false boolean,
  paused_variables jsonb,
  results jsonb
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with alvo as (
    select r.id
      from public.workflow_runs r
     where r.status = 'paused'
       and r.waiting_until is not null
       and r.waiting_until <= now()
       and r.remaining_steps is not null
       and jsonb_array_length(r.remaining_steps) > 0
     order by r.waiting_until
     limit 1
       for update skip locked
  )
  update public.workflow_runs r
     set status = 'running',
         current_step = 'acoes',
         waiting_until = null,
         locked_by = _worker_id,
         locked_until = now() + interval '5 minutes',
         heartbeat_at = now(),
         attempt = coalesce(r.attempt, 0) + 1
    from alvo
   where r.id = alvo.id
  returning r.id, r.workflow_id, r.organization_id, r.user_id,
            r.paused_step_index, r.remaining_steps, r.paused_company_ids,
            r.paused_condition_false, r.paused_variables, r.results;
end;
$$;

revoke all on function public.claim_paused_workflow_run(text) from public, anon, authenticated;
grant execute on function public.claim_paused_workflow_run(text) to service_role;

-- Leitura da agenda de retomada para a tela de historico do run.
create or replace function public.workflow_run_aguardando(_run_id uuid)
returns timestamptz
language sql
stable
security definer
set search_path = public
as $$
  select r.waiting_until
    from public.workflow_runs r
   where r.id = _run_id
     and auth.uid() is not null
     and public.is_org_member(r.organization_id, auth.uid());
$$;

revoke all on function public.workflow_run_aguardando(uuid) from public, anon;
grant execute on function public.workflow_run_aguardando(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Cron de retomada: 1 minuto. A espera configurada no editor e em dias/horas,
-- entao o erro maximo de 1 minuto e irrelevante e evita um job por run.
-- ---------------------------------------------------------------------------
do $$
declare
  v_job bigint;
  v_existe boolean;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: workflow-engine-1min nao agendado aqui';
    return;
  end if;

  if not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'schema vault ausente: workflow-engine-1min nao agendado aqui';
    return;
  end if;

  if not exists (
    select 1 from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'
  ) then
    raise notice 'secret SUPABASE_SERVICE_ROLE_KEY ausente: workflow-engine-1min nao agendado aqui';
    return;
  end if;

  if not exists (
    select 1 from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'net' and p.proname = 'http_post'
  ) then
    raise notice 'net.http_post ausente: workflow-engine-1min nao agendado aqui';
    return;
  end if;

  for v_job in
    select jobid from cron.job
     where jobname = 'workflow-engine-1min'
        or command ilike '%workflow-engine%action=resume%'
  loop
    perform cron.unschedule(v_job);
  end loop;

  v_job := cron.schedule(
    'workflow-engine-1min',
    '* * * * *',
    $job$
      select net.http_post(
        url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/workflow-engine?action=resume&limit=10',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
        ),
        body := jsonb_build_object('trigger', 'cron-resume', 'at', now()),
        timeout_milliseconds := 120000
      );
    $job$
  );

  select exists (
    select 1 from cron.job
     where jobid = v_job
       and jobname = 'workflow-engine-1min'
       and active
  ) into v_existe;

  if not v_existe then
    raise exception 'workflow-engine-1min nao ficou ativo (jobid %)', v_job;
  end if;

  raise notice 'workflow-engine-1min ativo (jobid %)', v_job;
end $$;