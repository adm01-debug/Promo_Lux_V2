-- E090: nada apagado por limpeza automatica sem copia. Roda em banco com a
-- estrutura real, dentro de transacao com ROLLBACK:
--   psql "$URL_LOCAL" -f scripts/sql/check-limpezas-arquivam.sql
\set ON_ERROR_STOP on
BEGIN;

CREATE FUNCTION pg_temp.exige(ok boolean, caso text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %', caso; END IF;
  RAISE NOTICE 'ok: %', caso;
END $$;
CREATE FUNCTION pg_temp.copias(t text) RETURNS bigint LANGUAGE sql AS
  'SELECT count(*) FROM public.arquivo_de_linhas WHERE tabela = t';

SELECT pg_temp.exige(
  NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'daily-rate-limit-retention' AND active),
  'rotina das janelas de limite desligada');

-- Historico de rotinas: uma execucao vencida e uma recente.
INSERT INTO cron.job_run_details (jobid, runid, command, status, username, start_time)
VALUES (999999, 900000001, 'select 1 /* e090 */', 'succeeded', current_user, now() - interval '31 days'),
       (999999, 900000002, 'select 1 /* e090 */', 'succeeded', current_user, now() - interval '29 days');
SELECT public.prune_cron_job_run_details(30, 20000);
SELECT pg_temp.exige(
  (SELECT count(*) FROM cron.job_run_details WHERE jobid = 999999) = 1
  AND (SELECT count(*) FROM public.arquivo_de_linhas
        WHERE tabela = 'cron.job_run_details' AND linha->>'runid' = '900000001'
          AND linha->>'comando_md5' = md5('select 1 /* e090 */')) = 1
  AND EXISTS (SELECT 1 FROM public.arquivo_de_comandos WHERE comando = 'select 1 /* e090 */'),
  'execucao vencida copiada com o comando antes de sair; a recente fica');
SELECT pg_temp.exige(public.prune_cron_job_run_details(30, 20000) = 0, 'repetir nao duplica');

-- Falha ao copiar: o original permanece.
INSERT INTO cron.job_run_details (jobid, runid, command, status, username, start_time)
VALUES (999999, 900000003, 'select 2', 'succeeded', current_user, now() - interval '31 days');
ALTER TABLE public.arquivo_de_linhas ADD CONSTRAINT e090_falha CHECK (false) NOT VALID;
DO $$ BEGIN
  PERFORM public.prune_cron_job_run_details(30, 20000);
  RAISE EXCEPTION 'FALHOU: limpou sem conseguir copiar';
EXCEPTION WHEN check_violation THEN NULL;
END $$;
SELECT pg_temp.exige(
  EXISTS (SELECT 1 FROM cron.job_run_details WHERE runid = 900000003),
  'copia falhou, original intacto');
ALTER TABLE public.arquivo_de_linhas DROP CONSTRAINT e090_falha;

-- Chamadas das rotinas: a limpeza de 7 dias da funcao real passa a copiar.
INSERT INTO public.cron_http_archive (response_id, status_code, timed_out, response_created)
VALUES (-1, 200, false, now() - interval '8 days');
INSERT INTO public.cron_http_pedidos (request_id, jobname, created_at)
VALUES (-1, 'e090', now() - interval '8 days');
SELECT public.archive_cron_http_results();
SELECT pg_temp.exige(
  EXISTS (SELECT 1 FROM public.arquivo_de_linhas WHERE tabela = 'cron_http_archive' AND linha->>'response_id' = '-1')
  AND EXISTS (SELECT 1 FROM public.arquivo_de_linhas WHERE tabela = 'cron_http_pedidos' AND linha->>'request_id' = '-1'),
  'chamadas com mais de 7 dias copiadas');

-- Janelas de limite: mesmo chamada a mao, a limpeza deixa copia.
INSERT INTO public.auth_rate_limits (identifier, attempts, last_attempt)
VALUES ('e090-teste', 1, now() - interval '8 days');
SELECT public.prune_auth_rate_limits();
SELECT pg_temp.exige(pg_temp.copias('auth_rate_limits') = 1, 'janela de limite copiada');

-- As demais tabelas com limpeza automatica tem o gatilho.
SELECT pg_temp.exige(count(*) = 12, 'gatilho nas 12 tabelas')
FROM pg_trigger WHERE tgname = 'arquivar_antes_de_sumir';

-- A API le, nao altera; usuario comum nao ve.
SELECT pg_temp.exige(
  has_table_privilege('service_role', t, 'SELECT')
  AND NOT has_table_privilege('service_role', t, 'INSERT,UPDATE,DELETE,TRUNCATE')
  AND NOT has_table_privilege('authenticated', t, 'SELECT,INSERT,UPDATE,DELETE')
  AND NOT has_table_privilege('anon', t, 'SELECT,INSERT,UPDATE,DELETE'),
  'permissoes de ' || t)
FROM unnest(ARRAY['public.arquivo_de_linhas', 'public.arquivo_de_comandos']) t;

ROLLBACK;
