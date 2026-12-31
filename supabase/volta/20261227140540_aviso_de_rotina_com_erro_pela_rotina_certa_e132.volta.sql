-- Desfazer da E132 (20261227140540).
-- As duas funcoes que ela reescreveu voltam ao corpo original e vivem no arquivo de BASE:
--   20261227140011_resgate_4_prs_867_868_869_898.volta.sql  (chamar_edge e archive_cron_http_results)
-- Aqui fica so o que e desta migration: a propria tabela.
--
-- GUARDA: a tabela guarda o registro dos pedidos que a rotina fez. Desfazer com linha dentro
-- apagaria prova de execucao real, e recusa em vez de apagar. Tabela com linha so sai por decisao
-- do dono, com exportacao antes.
\set ON_ERROR_STOP on
BEGIN;
DO $g$
DECLARE
  v_linhas bigint;
BEGIN
  IF to_regclass('public.cron_http_pedidos') IS NULL THEN
    RAISE NOTICE 'desfazer E132: cron_http_pedidos ja nao existe';
    RETURN;
  END IF;
  EXECUTE 'SELECT count(*) FROM public.cron_http_pedidos' INTO v_linhas;
  IF v_linhas > 0 THEN
    RAISE EXCEPTION 'desfazer E132 RECUSADO: cron_http_pedidos tem % linha(s) de pedido real. Nao apague dado de execucao para voltar a estrutura.', v_linhas;
  END IF;
  DROP TABLE public.cron_http_pedidos;
  RAISE NOTICE 'desfazer E132: cron_http_pedidos vazia, removida';
END $g$;
COMMIT;
