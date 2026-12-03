-- ============================================================
-- Etapas 245 e 250 de docs/qa/04-PLANO.md — retencao para as duas tabelas
-- de snapshot que cresciam sem nenhuma rotina de limpeza.
--
-- Medido em producao (2026-12-03): banco de 326 MB, e as duas maiores
-- tabelas sem poda eram db_health_snapshots (7,6 MB, 34.195 linhas desde
-- 30/07/2026, ~288 linhas/dia com capture_db_health_snapshot a cada 5 min)
-- e circuit_breaker_snapshots (3,5 MB, 27.568 linhas, 16.128 nos ultimos
-- 7 dias). Nenhuma tinha prune_* nem cron de limpeza.
--
-- Retencao de 30 dias: mesma janela das rotinas prunes vizinhas
-- (prune_qa_reaper_runs(30), prune_cron_job_run_details(30, ...)) e cobre a
-- analise de tendencia mensal da tela de monitoramento.
--
-- Custo evitado: sem poda, as duas somadas cresceriam ~1,1 milhao de linhas
-- por ano (~90 MB/ano) e as consultas de saude do banco ficariam mais caras
-- a cada mes.
-- ============================================================

create or replace function public.prune_db_health_snapshots(_retention_days integer default 30)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_count integer := 0;
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    raise exception 'Acesso negado: requer papel de administrador';
  end if;

  if _retention_days is null or _retention_days < 1 then
    raise exception 'retencao invalida: % (minimo 1 dia)', _retention_days;
  end if;

  with del as (
    delete from public.db_health_snapshots
    where captured_at < now() - make_interval(days => _retention_days)
    returning 1
  )
  select count(*) into v_count from del;

  return v_count;
end;
$function$;

revoke all on function public.prune_db_health_snapshots(integer) from public;
revoke all on function public.prune_db_health_snapshots(integer) from anon, authenticated;
grant execute on function public.prune_db_health_snapshots(integer) to service_role;

create or replace function public.prune_circuit_breaker_snapshots(_retention_days integer default 30)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_count integer := 0;
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    raise exception 'Acesso negado: requer papel de administrador';
  end if;

  if _retention_days is null or _retention_days < 1 then
    raise exception 'retencao invalida: % (minimo 1 dia)', _retention_days;
  end if;

  with del as (
    delete from public.circuit_breaker_snapshots
    where captured_at < now() - make_interval(days => _retention_days)
    returning 1
  )
  select count(*) into v_count from del;

  return v_count;
end;
$function$;

revoke all on function public.prune_circuit_breaker_snapshots(integer) from public;
revoke all on function public.prune_circuit_breaker_snapshots(integer) from anon, authenticated;
grant execute on function public.prune_circuit_breaker_snapshots(integer) to service_role;

-- Agenda diaria na mesma faixa das demais prune-*-daily (03h), fora dos
-- horarios das coletas. cron.schedule e idempotente pelo nome.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'prune-db-health-snapshots-daily',
      '10 3 * * *',
      $cron$ select public.prune_db_health_snapshots(30); $cron$
    );
    perform cron.schedule(
      'prune-circuit-breaker-snapshots-daily',
      '12 3 * * *',
      $cron$ select public.prune_circuit_breaker_snapshots(30); $cron$
    );
  end if;
end $$;