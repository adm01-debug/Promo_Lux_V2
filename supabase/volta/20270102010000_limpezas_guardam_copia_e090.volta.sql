-- Desfazer da E090 (20270102010000): tira os gatilhos e o arquivo, devolve a
-- funcao anterior e religa a rotina das janelas de limite.
--
-- RECUSA se ja houver copia arquivada, ou linha de limite com mais de 7 dias
-- (a rotina religada a apagaria). Nenhum dado e apagado aqui.
\set ON_ERROR_STOP on
BEGIN;

DO $g$
BEGIN
  IF to_regclass('public.arquivo_de_linhas') IS NOT NULL THEN
    -- Trava antes de conferir: nenhuma copia entra entre a conferencia e o DROP.
    LOCK TABLE public.arquivo_de_linhas, public.arquivo_de_comandos IN ACCESS EXCLUSIVE MODE;
    IF EXISTS (SELECT 1 FROM public.arquivo_de_linhas)
       OR EXISTS (SELECT 1 FROM public.arquivo_de_comandos) THEN
      RAISE EXCEPTION 'desfazer recusado: o arquivo ja guarda copias';
    END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM public.auth_rate_limits WHERE last_attempt < now() - interval '24 hours')
     OR EXISTS (SELECT 1 FROM public.api_rate_limits WHERE window_start < now() - interval '7 days')
     OR EXISTS (SELECT 1 FROM public.api_org_rate_limits WHERE window_start < now() - interval '7 days')
     OR EXISTS (SELECT 1 FROM public.oracle_rate_limits WHERE window_start < now() - interval '7 days') THEN
    RAISE EXCEPTION 'desfazer recusado: religar a rotina apagaria janelas de limite antigas';
  END IF;
END
$g$;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'auth_rate_limits', 'api_rate_limits', 'api_org_rate_limits',
    'oracle_rate_limits', 'org_function_rate_limits',
    'cron_http_archive', 'cron_http_pedidos',
    'apollo_search_cache', 'idempotency_keys', 'oauth_state_nonces',
    'push_subscriptions', 'deal_task_calendar_links'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS arquivar_antes_de_sumir ON public.%I', t);
  END LOOP;
END $$;

-- Funcao anterior, como estava em producao em 02/01/2027 (pg_get_functiondef).
CREATE OR REPLACE FUNCTION public.prune_cron_job_run_details(_retention_days integer DEFAULT 30, _batch integer DEFAULT 20000)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_total integer := 0;
  v_batch integer := 0;
begin
  -- Guarda: cron nao tem auth.uid(), mas se alguem chamar pela API REST com
  -- papel de usuario a funcao nao pode servir de ferramenta de limpeza.
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    raise exception 'Acesso negado: requer papel de administrador';
  end if;

  if _retention_days is null or _retention_days < 1 then
    raise exception 'retencao invalida: % (minimo 1 dia)', _retention_days;
  end if;

  if _batch is null or _batch < 1 or _batch > 200000 then
    raise exception 'lote invalido: % (entre 1 e 200000)', _batch;
  end if;

  loop
    delete from cron.job_run_details
    where runid in (
      select runid
      from cron.job_run_details
      where start_time < now() - make_interval(days => _retention_days)
      limit _batch
    );
    get diagnostics v_batch = row_count;
    v_total := v_total + v_batch;
    exit when v_batch < _batch;
  end loop;

  return v_total;
end;
$function$;

DROP FUNCTION IF EXISTS public.arquivar_linhas_apagadas();
DROP TABLE IF EXISTS public.arquivo_de_linhas;
DROP TABLE IF EXISTS public.arquivo_de_comandos;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.alter_job(j.jobid, active := true)
    FROM cron.job j WHERE j.jobname = 'daily-rate-limit-retention';
  END IF;
END $$;

COMMIT;
