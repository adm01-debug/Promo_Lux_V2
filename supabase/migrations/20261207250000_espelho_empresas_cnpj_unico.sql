-- Indice que o espelho de empresas exige: um CNPJ, uma linha por organizacao.
--
-- Contexto (docs/estado/06-fontes-de-entidades.md): clientes, fornecedores e
-- transportadoras sao de propriedade do Singu_V2 e chegam ao LUX por rotina de
-- sincronizacao. Reconciliar um CNPJ da origem com a linha espelhada exige que
-- o CNPJ identifique UMA linha; sem isso, dois cadastros com o mesmo CNPJ
-- disputam a mesma linha e o sync nao sabe qual atualizar.
--
-- Medido em producao em 2026-12-07: 5 empresas, todas com CNPJ de 14 digitos,
-- 0 duplicados, 0 vazios.
--
-- Nao ha normalizacao aqui: a constraint companies_cnpj_formato ja obriga o
-- formato '^[0-9]{14}$' ou NULL, entao a coluna chega sempre em digitos puros.
-- Normalizar de novo so criaria uma expressao de indice que nada garante.
--
-- O indice e parcial (so CNPJ preenchido) porque a maioria das empresas
-- coletadas de web nao tem CNPJ e NULL nao deve colidir consigo mesma.
--
-- Idempotente e fail-open para o dado existente: se houver duplicata, o indice
-- NAO e criado e a migration avisa com WARNING em vez de derrubar o deploy.
-- Resolver duplicata e decisao de negocio (qual cadastro fica), nao de migration.

DO $$
DECLARE
  v_dups integer;
BEGIN
  SELECT count(*) INTO v_dups
  FROM (
    SELECT cnpj
    FROM public.companies
    WHERE cnpj IS NOT NULL
    GROUP BY cnpj
    HAVING count(*) > 1
  ) d;

  IF v_dups > 0 THEN
    RAISE WARNING
      'uq_companies_organization_cnpj NAO criado: % CNPJ(s) repetido(s) em companies. Resolva a duplicata e reaplique.',
      v_dups;
    RETURN;
  END IF;

  CREATE UNIQUE INDEX IF NOT EXISTS uq_companies_organization_cnpj
    ON public.companies (organization_id, cnpj)
    WHERE cnpj IS NOT NULL;

  RAISE NOTICE 'uq_companies_organization_cnpj pronto.';
END
$$;

-- Fora do bloco acima: com duplicata o indice nao existe, e um COMMENT sobre
-- objeto inexistente derrubaria a migration inteira, justamente o caso que o
-- WARNING existe para evitar. COMMENT ON INDEX nao aceita IF EXISTS no
-- Postgres, entao a guarda e pela existencia no catalogo.
DO $$
BEGIN
  IF to_regclass('public.uq_companies_organization_cnpj') IS NOT NULL THEN
    COMMENT ON INDEX public.uq_companies_organization_cnpj IS
      'Um CNPJ identifica uma empresa por organizacao. Chave de reconciliacao do espelho vindo do Singu_V2 (docs/estado/06-fontes-de-entidades.md).';
  END IF;
END
$$;