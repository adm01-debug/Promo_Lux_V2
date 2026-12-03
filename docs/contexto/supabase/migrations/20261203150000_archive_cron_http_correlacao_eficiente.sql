-- ============================================================
-- Etapa 244 de docs/qa/04-PLANO.md — archive_cron_http_results deixa de
-- varrer cron.job_run_details uma vez por resposta HTTP.
--
-- Medido em produção (2026-12-03): 26 s por execucao a cada 10 min
-- (a consulta mais cara de pg_stat_statements: 26.757 ms de media em
-- 1.181 chamadas). Cron.job_run_details nao tem indice em start_time e o
-- schema cron nao pertence ao projeto (create index devolve "must be owner
-- of table job_run_details"), entao a correcao e na consulta.
--
-- Antes: a juncao com cron.job_run_details era refeita para cada linha de
-- net._http_response (240 varreduras completas de 320 mil linhas).
-- Depois: a janela de tempo e filtrada uma unica vez, materializada, e a
-- correlacao por resposta percorre apenas as linhas dessa janela.
-- Medido depois: ~0,2 s de trabalho no banco (~125x mais rapido).
--
-- Assinatura, SECURITY DEFINER, search_path, delete de 7 dias, alerta de
-- falhas e agenda permanecem identicos aos de 20261125123000_cron_http_archive_7dias.sql.
-- ============================================================

create or replace function public.archive_cron_http_results()
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_linhas integer := 0;
  v_falha  record;
  v_org    uuid;
  v_admin  uuid;
begin
  if to_regclass('net._http_response') is null then
    raise notice 'pg_net ausente: nada a arquivar';
    return 0;
  end if;

  -- GUARD: cron.job_run_details nao tem indice em start_time e nao pode
  -- receber indice (schema do pg_cron). Nao reescreva esta juncao como
  -- correlacao por linha: volta a custar ~26 s por execucao.
  with resp as materialized (
    select r.id, r.created
    from net._http_response r
    where r.created > now() - interval '60 minutes'
  ),
  janela as (
    select min(created) - interval '10 seconds' as de,
           max(created) + interval '2 seconds'  as ate
    from resp
  ),
  runs as materialized (
    select x.jobid, x.start_time, j.jobname
    from cron.job_run_details x
    join cron.job j on j.jobid = x.jobid
    cross join janela w
    where x.start_time between w.de and w.ate
  )
  insert into public.cron_http_archive
    (response_id, jobid, jobname, status_code, timed_out, error_msg, response_created)
  select
    r.id,
    d.jobid,
    d.jobname,
    r.status_code,
    coalesce(r.timed_out, false),
    r.error_msg,
    r.created
  from net._http_response r
  left join lateral (
    select x.jobid, x.jobname
    from runs x
    where x.start_time between r.created - interval '10 seconds' and r.created + interval '2 seconds'
    order by abs(extract(epoch from (x.start_time - r.created)))
    limit 1
  ) d on true
  where r.created > now() - interval '60 minutes'
  on conflict (response_id) do nothing;

  get diagnostics v_linhas = row_count;

  delete from public.cron_http_archive
  where response_created < now() - interval '7 days';

  for v_falha in
    select a.jobname,
           count(*)              as chamadas,
           max(a.status_code)    as pior_status,
           bool_or(a.timed_out)  as teve_timeout
    from public.cron_http_archive a
    where a.response_created > now() - interval '15 minutes'
      and (a.status_code >= 500 or a.timed_out)
    group by a.jobname
  loop
    if exists (
      select 1
      from public.notifications n
      where n.metadata->>'kind' = 'cron_http_error'
        and coalesce(n.metadata->>'jobname', '') = coalesce(v_falha.jobname, '')
        and n.created_at > now() - interval '1 hour'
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
          'Edge function agendada falhando',
          format(
            '%s: %s chamada(s) com %s nos ultimos 15 min.',
            coalesce(v_falha.jobname, 'job sem correlacao de horario'),
            v_falha.chamadas,
            case when v_falha.teve_timeout then 'timeout' else 'HTTP ' || coalesce(v_falha.pior_status::text, '?') end
          ),
          jsonb_build_object(
            'kind', 'cron_http_error',
            'jobname', v_falha.jobname,
            'status_code', v_falha.pior_status,
            'timed_out', v_falha.teve_timeout,
            'calls', v_falha.chamadas
          )
        );
      end loop;
    end loop;
  end loop;

  return v_linhas;
end
$function$
