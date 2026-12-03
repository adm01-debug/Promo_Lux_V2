-- Etapa 029 (continuacao) — tira do banco as funcoes de SQL arbitrario que
-- sobraram depois da remocao de `exec_sql`.
--
-- A `20261130060000_remove_exec_sql_run_readonly.sql` derrubou `exec_sql` e
-- entregou `run_readonly_query` no lugar, endurecida pela
-- `20261202030000_run_readonly_query_endurecida.sql`. Mas `mcp_exec`,
-- `mcp_exec_many` e `_qa_run_test` nasceram fora do versionamento junto com a
-- `exec_sql` e NAO foram removidas: a `20261113185209` apenas revogou EXECUTE
-- de PUBLIC/anon/authenticated, e a `service_role` continuou com poder total
-- sobre elas. Como toda edge function roda com a service_role key, qualquer
-- uma delas ainda e um canal de SQL arbitrario no banco de producao.
--
-- Nenhum chamador no repositorio: `git grep` em `src/`, `supabase/functions/`,
-- `scripts/` e `e2e/` so acha mencao em comentario
-- (`scripts/check-schema-replay-drift.sh:26,97`, que cita `mcp_exec` como
-- exemplo de objeto criado fora do versionamento) e nas migrations de baseline
-- `20261113185209` e `20261124070000`. A edge `mcp-query/index.ts:284` usa
-- `run_readonly_query`.
--
-- Trabalho recuperado da branch `claude/fix-mcp-sql-read-only-261125-2345`
-- (nunca mergeada): o bloco abaixo e o dela. A outra metade daquela branch
-- (uma funcao `mcp_query` propria) NAO entra: a `main` ja resolveu o canal de
-- leitura com `run_readonly_query`, que e mais nova e passou por dois
-- endurecimentos.
--
-- Idempotente: em banco onde as funcoes nunca existiram o bloco nao faz nada.
-- Se alguma tiver dependente e o DROP falhar, o EXECUTE e revogado de todos os
-- papeis — a funcao deixa de ser alcancavel em vez de ficar exposta.

DO $$
DECLARE
  alvo record;
BEGIN
  FOR alvo IN
    SELECT p.oid::regprocedure AS assinatura
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('exec_sql', 'mcp_exec', 'mcp_exec_many', '_qa_run_test')
  LOOP
    BEGIN
      EXECUTE format('DROP FUNCTION %s', alvo.assinatura);
      RAISE NOTICE 'removida: %', alvo.assinatura;
    EXCEPTION WHEN dependent_objects_still_exist THEN
      EXECUTE format(
        'REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated, service_role',
        alvo.assinatura
      );
      RAISE WARNING 'nao removida por dependentes, EXECUTE revogado de todos: %', alvo.assinatura;
    END;
  END LOOP;
END $$;
