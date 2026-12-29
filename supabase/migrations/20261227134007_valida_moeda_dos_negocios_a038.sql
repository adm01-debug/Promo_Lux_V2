-- =========================================================================
-- E143 (A-038): valida public.deals_currency_lista nos negocios antigos.
--
-- A etapa 121 (20261202060200) criou a regra com NOT VALID: vale para escrita
-- nova, mas as linhas anteriores nunca foram conferidas.
--
-- Antes de validar, corrige so o que tem leitura unica, e do mesmo jeito que
-- o front ja le (`src/lib/money.ts`: apara, poe em maiusculas, vazio = BRL),
-- mais os dois simbolos sem ambiguidade (R$ e US$). A lista de moedas e a
-- mesma da etapa 121.
--
-- Qualquer outro valor NAO e adivinhado: a regra fica sem validar (continua
-- valendo para escrita nova), sai um WARNING e o dono decide a moeda certa.
-- Nao para a fila: as migrations seguintes e o front dependem de rodarem juntas.
-- Para ver quais sao:
--   SELECT id, currency, value FROM public.deals
--    WHERE currency NOT IN ('BRL','USD','EUR','GBP','ARS','CLP','COP','MXN','PYG','UYU');
--
-- A-039 (origens e categorias) fica de fora: depende da decisao D37.
-- =========================================================================

UPDATE public.deals AS d
   SET currency = c.nova
  FROM (
    SELECT id,
           CASE upper(btrim(currency, E' \t\r\n'))
             WHEN '' THEN 'BRL'
             WHEN 'R$' THEN 'BRL'
             WHEN 'US$' THEN 'USD'
             ELSE upper(btrim(currency, E' \t\r\n'))
           END AS nova
      FROM public.deals
  ) AS c
 WHERE d.id = c.id
   AND d.currency <> c.nova
   AND c.nova IN ('BRL','USD','EUR','GBP','ARS','CLP','COP','MXN','PYG','UYU');

DO $$
BEGIN
  ALTER TABLE public.deals VALIDATE CONSTRAINT deals_currency_lista;
EXCEPTION WHEN check_violation THEN
  RAISE WARNING 'deals_currency_lista segue sem validar: ha negocio com moeda fora da lista';
END;
$$;

-- Reverter (os valores antigos ficam em public.audit_logs.old_data):
--   ALTER TABLE public.deals DROP CONSTRAINT deals_currency_lista;
--   (restaurar currency a partir de audit_logs, se for o caso)
--   depois recriar a regra com NOT VALID, como em 20261202060200.
