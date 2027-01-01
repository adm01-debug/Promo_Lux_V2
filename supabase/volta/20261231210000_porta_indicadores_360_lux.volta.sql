-- Volta da porta indicadores-360 do Promo_Lux_V2 (E325).
--
-- Devolve o banco ao estado anterior a 20261231210000: tira a funcao
-- `indicadores_360_lux(text)` e a tabela `indicadores_360_chaves`. Rode como
-- migration nova em supabase/migrations/, com aprovacao do dono.
--
-- Se a tabela ja tiver chave cadastrada (ou o Promo 360 tiver cadastrado a
-- fonte), o desfazer recusa em vez de apagar a chave: tire as chaves antes, de
-- proposito. Nada de dado de negocio e tocado aqui.
--
-- Sem meta-comando de psql (`\set`, ON_ERROR_STOP): o aplicador de migration
-- manda o texto direto ao servidor e o meta-comando derrubaria a volta inteira.

BEGIN;

DROP FUNCTION IF EXISTS public.indicadores_360_lux(text);

DO $g$
BEGIN
  IF to_regclass('public.indicadores_360_chaves') IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM public.indicadores_360_chaves) THEN
      RAISE EXCEPTION 'desfazer recusado: indicadores_360_chaves tem chave cadastrada';
    END IF;
    DROP TABLE public.indicadores_360_chaves;
  END IF;
END
$g$;

COMMIT;
