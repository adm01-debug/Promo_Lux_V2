-- Desfazer da E132 (20261227140540).
-- As duas funcoes que ela reescreveu voltam ao corpo original e vivem no arquivo de BASE:
--   20261227140011_resgate_4_prs_867_868_869_898.volta.sql  (chamar_edge e archive_cron_http_results)
-- Aqui fica so o que e desta migration: as linhas de registro do pedido e a propria tabela.
-- As linhas saem primeiro (sao o registro do que a E132 ligou); a tabela, vazia, sai depois.
\set ON_ERROR_STOP on
BEGIN;
DO $g$
BEGIN
  IF to_regclass('public.cron_http_pedidos') IS NULL THEN
    RAISE NOTICE 'desfazer E132: cron_http_pedidos ja nao existe';
    RETURN;
  END IF;
END $g$;
DELETE FROM public.cron_http_pedidos;
DROP TABLE IF EXISTS public.cron_http_pedidos;
COMMIT;
