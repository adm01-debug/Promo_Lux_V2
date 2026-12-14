-- ─────────────────────────────────────────────────────────────────────────────
-- Gap D4 (docs/auditoria-planejado/02-gaps-enterprise.md:68): firmographics
-- completos. `companies` ja tem `employees` (texto livre) e `revenue`, mas nao
-- tem funding, crescimento de headcount, empresa-mae nem CNAE persistido — o
-- `cnpj-enrich` calcula `cnae_code`/`cnae_text`
-- (supabase/functions/cnpj-enrich/index.ts:100-101) e hoje so devolve para a
-- tela, sem gravar em coluna.
--
-- FIX: colunas nullable, sem default e sem backfill. Nenhum dado existente muda;
-- a UI grava quando o usuario preenche ou quando o enrich traz do CNPJ.
--
-- Sem grants novos (as colunas herdam o grant de tabela), sem policy nova, sem
-- trigger: sao colunas de leitura/escrita no mesmo escopo de organizacao da
-- propria `companies`.
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS cnae_code text,
  ADD COLUMN IF NOT EXISTS cnae_text text,
  ADD COLUMN IF NOT EXISTS funding_stage text,
  ADD COLUMN IF NOT EXISTS funding_total_usd numeric,
  ADD COLUMN IF NOT EXISTS last_funding_at date,
  ADD COLUMN IF NOT EXISTS headcount integer,
  ADD COLUMN IF NOT EXISTS headcount_growth_pct numeric,
  ADD COLUMN IF NOT EXISTS parent_company text;

COMMENT ON COLUMN public.companies.cnae_code IS 'CNAE principal (codigo) vindo do cnpj-enrich';
COMMENT ON COLUMN public.companies.cnae_text IS 'Descricao do CNAE principal';
COMMENT ON COLUMN public.companies.funding_stage IS 'Estagio da ultima rodada (bootstrap, seed, series_a, ...)';
COMMENT ON COLUMN public.companies.funding_total_usd IS 'Total captado em rodadas, em dolar';
COMMENT ON COLUMN public.companies.last_funding_at IS 'Data da ultima rodada de investimento';
COMMENT ON COLUMN public.companies.headcount IS 'Numero de funcionarios (numerico, complementa `employees` textual)';
COMMENT ON COLUMN public.companies.headcount_growth_pct IS 'Crescimento de headcount (%), tipicamente 6 ou 12 meses';
COMMENT ON COLUMN public.companies.parent_company IS 'Empresa-mae ou grupo economico';