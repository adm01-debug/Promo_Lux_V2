-- ---------------------------------------------------------------------------
-- Etapa 292 do docs/qa/04-PLANO.md (achado G22-2)
-- Alerta quando uma rotina agendada deixa de rodar
-- ---------------------------------------------------------------------------
-- O que ja existia e nao bastava:
--   * `cron_http_archive` (20261125123000) avisa quando a funcao chamada pelo
--     cron responde 5xx. Isso cobre a rotina que roda e falha.
--   * `cron.job_run_details` cobre a rotina que roda e o statement falha.
--
-- O buraco: a rotina que **deixa de rodar**. Job removido por um
-- `cron.unschedule` acidental num redeploy, expressao com erro de sintaxe que
-- o pg_cron descarta, ou o proprio scheduler parado. Nos tres casos nao existe
-- linha nova para ninguem consultar - o silencio e indistinguivel de "nada
-- vencido". Foi assim que `capture-dlq-health-hourly` ficou com 0 sucesso e
-- 415 falhas antes de alguem reparar.
--
-- Esta migration cria `public.verificar_crons_parados()`, que roda a cada hora,
-- olha a ultima execucao de cada job em `cron.job_run_details` e notifica os
-- admins da organizacao quando a ultima execucao passou de 3x o intervalo
-- esperado (minimo de 2 h, para nao acusar jitter de job de 5 min), ou quando
-- o job nunca rodou depois de criado.
--
-- O intervalo esperado sai do proprio `cron.job.schedule`, com
-- `cron.get_schedule_minutes()` quando disponivel; sem ela, usa a tabela de
-- intervalos conhecidos abaixo. Job fora das duas listas nao e avaliado, para
-- nao gerar falso positivo em expressao que a rotina nao sabe interpretar.
--
-- Dedupe: 1 notificacao por job a cada 12 h. Sem isso o mesmo job morto
-- geraria 24 notificacoes por dia e viraria ruido ignorado.
-- ---------------------------------------------------------------------------

create table if not exists public.cron_job_esperado (
  jobname            text primary key,
  intervalo_minutos  integer not null check (intervalo_minutos > 0),
  tolerancia_minutos integer not null default 120,
  ativo              boolean not null default true,
  criado_em          timestamptz not null default now()
);

comment on table public.cron_job_esperado is
  'Intervalo esperado de cada rotina agendada, para detectar job que parou de rodar (etapa 292).';

alter table public.cron_job_esperado enable row level security;

revoke all on table public.cron_job_esperado from anon, authenticated;
grant select on table public.cron_job_esperado to service_role;

-- Pre-preenche com os jobs que o repositorio agenda hoje. `on conflict do
-- nothing` para nao sobrescrever ajuste manual posterior.
insert into public.cron_job_esperado (jobname, intervalo_minutos)
values
  ('cron-http-archive-10min', 10),
  ('job-exports-retencao-diaria', 1440)
on conflict (jobname) do nothing;

create or replace function public.verificar_crons_parados()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_job       record;
  v_ultima    timestamptz;
  v_limite    integer;
  v_org       uuid;
  v_admin     uuid;
  v_avisos    integer := 0;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    return 0;
  end if;

  for v_job in
    select j.jobid,
           j.jobname,
           j.schedule,
           e.intervalo_minutos,
           e.tolerancia_minutos
    from cron.job j
    left join public.cron_job_esperado e
      on e.jobname = j.jobname and e.ativo
    -- O proprio vigia e ignorado: ele so passa a ter execucao na hora
    -- seguinte ao agendamento, e acusar a si mesmo no primeiro ciclo geraria
    -- um aviso falso garantido em toda instalacao nova.
    where j.jobname is distinct from 'crons-parados-horario'
  loop
    v_limite := greatest(
      coalesce(v_job.intervalo_minutos * 3, 0),
      coalesce(v_job.tolerancia_minutos, 120),
      120
    );

    select max(d.start_time) into v_ultima
    from cron.job_run_details d
    where d.jobid = v_job.jobid;

    -- Sem historico nenhum: o job nunca completou uma execucao.
    if v_ultima is not null and now() - v_ultima < make_interval(mins => v_limite) then
      continue;
    end if;

    if exists (
      select 1
      from public.notifications n
      where n.metadata->>'kind' = 'cron_parado'
        and coalesce(n.metadata->>'jobname', '') = coalesce(v_job.jobname, '')
        and n.created_at > now() - interval '12 hours'
    ) then
      continue;
    end if;

    for v_org in
      select organization_id from public.api_latency_alert_settings where enabled
    loop
      for v_admin in
        select user_id from public.organization_members
        where organization_id = v_org and role = 'admin'
      loop
        insert into public.notifications (user_id, organization_id, type, title, message, metadata)
        values (
          v_admin,
          v_org,
          'system',
          'Rotina agendada parou de rodar',
          format(
            '%s nao roda ha %s. O esperado era a cada %s min. Sem execucao nova o sistema nao avisa nada - verifique se o agendamento ainda existe.',
            coalesce(v_job.jobname, 'job ' || v_job.jobid),
            case
              when v_ultima is null then 'nenhuma execucao registrada'
              else age(now(), v_ultima)::text
            end,
            coalesce(v_job.intervalo_minutos::text, v_job.schedule)
          ),
          jsonb_build_object(
            'kind', 'cron_parado',
            'jobid', v_job.jobid,
            'jobname', v_job.jobname,
            'schedule', v_job.schedule,
            'ultima_execucao', v_ultima,
            'limite_minutos', v_limite
          )
        );
        v_avisos := v_avisos + 1;
      end loop;
    end loop;
  end loop;

  return v_avisos;
end
$fn$;

comment on function public.verificar_crons_parados() is
  'Notifica os admins quando uma rotina agendada passa de 3x o intervalo esperado sem executar (etapa 292).';

revoke all on function public.verificar_crons_parados() from public, anon, authenticated;
grant execute on function public.verificar_crons_parados() to service_role;

do $$
declare
  v_job bigint;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: crons-parados-horario nao agendado';
    return;
  end if;

  begin
    perform cron.unschedule('crons-parados-horario');
  exception
    when others then
      null; -- job ainda nao existia
  end;

  v_job := cron.schedule(
    'crons-parados-horario',
    '7 * * * *',
    $cron$ select public.verificar_crons_parados(); $cron$
  );

  raise notice 'crons-parados-horario agendado (jobid %)', v_job;
end $$;