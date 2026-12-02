-- =========================================================================
-- ETAPA 116 (G20-1): restricao de formato de CNPJ em public.companies.
--
-- A restricao equivalente existe comentada desde
-- `20260514211631_6b19ac15-65fa-4c53-a169-c42ed4aebda8.sql:16-18`, com o texto
-- "-- Actually, let's keep it flexible for now.", e nenhuma das migrations
-- seguintes criou restricao de CNPJ. As tabelas de cache de enriquecimento
-- exigem `cnpj ~ '^[0-9]{14}$'` (`20260723163333_*.sql:4,36`): com formato
-- livre em `companies`, a chave de cache nunca casa.
--
-- Mesma regra das tabelas de cache: formato (14 digitos crus), nao digito
-- verificador. O digito continua sendo validado no formulario
-- (`src/schemas/company.ts`), que e onde ha como explicar o erro ao usuario.
--
-- Depende da etapa 117 (`20261202060000_companies_cnpj_normalizacao.sql`), que
-- roda antes nesta mesma sequencia: a restricao abaixo e VALIDADA, e falha de
-- proposito se ainda houver linha fora do padrao -- melhor o deploy parar do
-- que a restricao entrar "NOT VALID" e nunca ser cobrada.
-- =========================================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.companies'::regclass
       AND conname  = 'companies_cnpj_formato'
  ) THEN
    ALTER TABLE public.companies
      ADD CONSTRAINT companies_cnpj_formato
      CHECK (cnpj IS NULL OR cnpj ~ '^[0-9]{14}$');
  END IF;
END $$;

COMMENT ON CONSTRAINT companies_cnpj_formato ON public.companies IS
  'Etapa 116: CNPJ so em 14 digitos crus, igual as tabelas de cache de enriquecimento.';

-- Reverter: ALTER TABLE public.companies DROP CONSTRAINT companies_cnpj_formato;
