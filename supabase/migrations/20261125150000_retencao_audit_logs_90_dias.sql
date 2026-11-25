-- ---------------------------------------------------------------------------
-- LGPD: a retencao de `audit_logs` passa a cumprir a promessa publicada.
--
-- `docs/LGPD.md` secao 6 promete "Logs de Auditoria: retidos por 90 dias".
-- O job `daily-log-retention` (cron 12, `15 3 * * *`) rodava
-- `prune_audit_logs(180)` e o default da propria funcao tambem era 180.
--
-- Medido em 25/11/2026 (producao, pttzwlbidamibjssqiqb):
--   audit_logs total ........ 377 linhas
--   com mais de 90 dias ..... 325 linhas (mais antiga 2026-07-30)
-- Ou seja: 86% do historico de auditoria estava retido alem do prazo
-- prometido ao titular. A proxima execucao do job (03:15 UTC) aplica o corte.
--
-- Correcao: o job passa a chamar `prune_audit_logs(90)` e o default da funcao
-- acompanha, para que uma chamada manual sem argumento nao volte a reter 180.
-- ---------------------------------------------------------------------------

create or replace function public.prune_audit_logs(retention_days integer default 90)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
DECLARE deleted_count int;
BEGIN
  DELETE FROM public.audit_logs WHERE created_at < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$function$;

do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: job daily-log-retention nao reagendado';
    return;
  end if;

  begin
    perform cron.unschedule('daily-log-retention');
  exception
    when others then
      raise notice 'daily-log-retention ainda nao agendado neste ambiente';
  end;

  perform cron.schedule(
    'daily-log-retention',
    '15 3 * * *',
    $cron$SELECT public.prune_api_request_logs(90); SELECT public.prune_audit_logs(90); SELECT public.prune_automation_execution_logs(60);$cron$
  );

  raise notice 'daily-log-retention reagendado com prune_audit_logs(90)';
end $$;