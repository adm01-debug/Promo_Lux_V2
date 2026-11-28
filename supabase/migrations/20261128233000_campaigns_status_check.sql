-- Etapa 109 (achados G20-2, G29-2), primeira coluna: campaigns.status.
--
-- A coluna nasceu como texto livre (20260403110857_*.sql:4). Um erro de
-- digitacao ("actve") cria uma situacao que nenhuma tela entende e a campanha
-- desaparece dos filtros sem erro nenhum.
--
-- Conjunto derivado do que a aplicacao REALMENTE entende: o tipo
-- CampaignStatus em src/components/lux/CampaignsView.tsx e as transicoes de
-- src/lib/campaigns.ts (etapa 108) usam exatamente estes quatro valores, e o
-- disparo (supabase/functions/campaign-dispatch/index.ts) filtra por 'active'.
--
-- NOT VALID: a restricao passa a valer para toda escrita nova imediatamente,
-- mas NAO varre as linhas existentes na aplicacao -- se houver valor legado a
-- migration nao falha e nao trava o lote inteiro. O levantamento dos valores
-- existentes roda em scripts/status-levantamento-109.py (somente leitura) e o
-- VALIDATE fica para a PR seguinte, depois de conferir que nao sobrou valor
-- fora da lista.

ALTER TABLE public.campaigns
  DROP CONSTRAINT IF EXISTS campaigns_status_check;

ALTER TABLE public.campaigns
  ADD CONSTRAINT campaigns_status_check
  CHECK (status IN ('draft', 'active', 'paused', 'completed'))
  NOT VALID;

COMMENT ON CONSTRAINT campaigns_status_check ON public.campaigns IS
  'Etapa 109: valores de status que a aplicacao entende. NOT VALID -- escrita nova e barrada, linhas antigas conferidas depois.';