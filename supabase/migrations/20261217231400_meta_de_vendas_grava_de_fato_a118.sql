-- A-118 / A-035: criar meta de vendas volta a funcionar.
--
-- Causa: `sales_goals.user_id` e NOT NULL e nao tinha padrao, mas o front grava
-- sem essa coluna (`src/hooks/useSalesGoals.ts`), porque o `types.ts` tambem nao
-- a listava — o compilador nao tinha como avisar. Toda criacao de meta morria
-- com 23502 (`null value in column "user_id"`), o que explica `sales_goals` com
-- ~0 linhas em producao enquanto a tela prometia metas.
-- Reproduzido no Postgres descartavel: o mesmo INSERT do hook devolve 23502.
--
-- Correcao: `user_id` passa a nascer com `auth.uid()`, como em
-- `notifications`, `campaign_recipients` e companhia. A coluna e o autor da
-- meta; quem a meta cobra continua em `owner_id`, que e outra coisa.

ALTER TABLE public.sales_goals
  ALTER COLUMN user_id SET DEFAULT auth.uid();

COMMENT ON COLUMN public.sales_goals.user_id IS
  'A-118: autor da meta. Nasce de auth.uid(); nao confundir com owner_id, que e o vendedor cobrado pela meta.';
