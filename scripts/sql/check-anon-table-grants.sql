-- CI Guard (etapa 023, seguimento): anon NAO escreve em tabela de public.
-- Saida: uma linha "<tabela>:<privilegio>" por desvio. Vazio = contrato cumprido.
\set ON_ERROR_STOP on
SELECT c.relname || ':' || p.priv
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
CROSS JOIN (VALUES ('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE')) AS p(priv)
WHERE n.nspname = 'public'
  -- A-016: view e matview tambem entram. A view criada depois de uma
  -- limpeza nascia com TODOS os privilegios para anon (9 casos medidos no
  -- Postgres descartavel) e este guard nao via, porque so olhava 'r'.
  AND c.relkind IN ('r', 'v', 'm', 'p', 'f')
  AND has_table_privilege('anon', c.oid, p.priv)
ORDER BY 1;
