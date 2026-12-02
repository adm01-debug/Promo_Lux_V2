-- =========================================================================
-- ETAPA 121 (G29-4): restringe os valores aceitos em public.deals.currency.
--
-- Hoje a coluna e `currency text NOT NULL DEFAULT 'BRL'` sem restricao
-- (`20260422202642_9410556c-61fb-4602-976b-7856c033c13d.sql:28-29`), entao
-- "brl", "R$" ou "USDD" criam uma "moeda" nova. O front agrupa o total por
-- moeda desde a etapa 120 (`src/lib/money.ts`), e cada variacao digitada
-- errada virou uma linha de total propria.
--
-- Lista: as tres moedas que o produto formata hoje (`src/lib/money.ts`,
-- `src/components/lux/deals/DealCard.tsx:47-48`) mais as do Mercosul/America
-- do Sul que um cliente brasileiro pode fechar. Ampliar e uma linha nesta
-- lista -- restringir depois nao e, por isso a lista nao e minimalista.
--
-- NOT VALID de proposito: NAO ha acesso SQL ao banco oficial
-- (`pttzwlbidamibjssqiqb`) nesta sessao, entao e NAO VERIFICADO se existe
-- linha com moeda fora da lista. "NOT VALID" cobra a regra de toda escrita
-- nova (INSERT e UPDATE) sem derrubar o deploy por causa de linha antiga.
-- Depois de limpar o historico, o dono valida com:
--   ALTER TABLE public.deals VALIDATE CONSTRAINT deals_currency_lista;
-- Levantamento: SELECT currency, count(*) FROM public.deals GROUP BY 1 ORDER BY 2 DESC;
-- =========================================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.deals'::regclass
       AND conname  = 'deals_currency_lista'
  ) THEN
    ALTER TABLE public.deals
      ADD CONSTRAINT deals_currency_lista
      CHECK (currency IN ('BRL','USD','EUR','GBP','ARS','CLP','COP','MXN','PYG','UYU'))
      NOT VALID;
  END IF;
END $$;

COMMENT ON CONSTRAINT deals_currency_lista ON public.deals IS
  'Etapa 121: codigo ISO-4217 em maiusculas, dentro da lista suportada pelo front.';

-- Reverter: ALTER TABLE public.deals DROP CONSTRAINT deals_currency_lista;
