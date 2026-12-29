-- Pausa rotinas de expurgo: os registros passam a ser guardados (ordem do dono, 25/12/2026).
-- Idempotente; nao apaga nada e nao muda tabela. Onde o job ou a extensao nao existem, nao faz nada.
--
-- Como religar um agendamento:
--   select cron.alter_job(jobid, active := true) from cron.job where jobname = '<nome>';
-- Como religar o trecho removido de uma rotina (ela continua rodando, so deixou de apagar):
--   reaplicar o CREATE OR REPLACE FUNCTION mais recente dela nas migrations anteriores a esta.

do $pausa$
declare
  nome text;
  alvo record;
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.alter_job(bigint,text,text,text,text,boolean)') is null then
    return;
  end if;
  foreach nome in array array[
    'daily-campaign-logs-retention',
    'daily-health-checks-retention',
    'daily-log-retention',
    'job-exports-retencao-diaria',
    'pg-net-snapshots-prune-weekly',
    'prune-api-latency-snapshots-daily',
    'prune-circuit-breaker-snapshots-daily',
    'prune-db-health-snapshots-daily',
    'prune-dlq-health-snapshots-daily',
    'prune-qa-reaper-runs-daily',
    'prune-scheduled-report-runs-monthly',
    'purge-dead-letter-daily',
    'purge-soft-deleted-daily'
  ] loop
    for alvo in execute 'select jobid from cron.job where jobname = $1' using nome loop
      perform cron.alter_job(alvo.jobid, active := false);
    end loop;
  end loop;
end
$pausa$;

-- Rotinas que fazem trabalho do sistema e tambem apagavam: troca somente o comando que apaga,
-- preservando o restante da definicao em vigor (dono, permissoes e search_path inclusos).
do $rotinas$
declare
  r record;
  alvo regprocedure;
  def text;
begin
  for r in
    select * from (values
      ('public.verificar_crons_parados()',
       'where\s+?j\.jobname\s+?is\s+?distinct\s+?from\s+?''crons-parados-horario''(?!\s+and\s+j\.active)',
       'where j.active and j.jobname is distinct from ''crons-parados-horario''',
       'where\s+j\.jobname\s+is\s+distinct\s+from\s+''crons-parados-horario''')
    ) as t(assinatura, comando, troca, conferencia)
  loop
    alvo := to_regprocedure(r.assinatura);
    continue when alvo is null;
    def := pg_get_functiondef(alvo);
    if def ~* r.comando then
      execute regexp_replace(def, r.comando, r.troca, 'gi');
    end if;
    if pg_get_functiondef(alvo) ~* r.conferencia then
      raise exception 'pausa de expurgo nao aplicada em %', r.assinatura;
    end if;
  end loop;
end
$rotinas$;
