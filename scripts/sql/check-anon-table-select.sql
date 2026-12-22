-- CI Guard (etapa 023, seguimento): tabelas de public legiveis por anon.
-- Comparado com scripts/sql/anon-table-select-baseline.txt (bidirecional).
\set ON_ERROR_STOP on
SELECT c.relname
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  -- A-016: view e matview tambem entram. A view criada depois de uma
  -- limpeza nascia com TODOS os privilegios para anon (9 casos medidos no
  -- Postgres descartavel) e este guard nao via, porque so olhava 'r'.
  AND c.relkind IN ('r', 'v', 'm', 'p', 'f')
  AND has_table_privilege('anon', c.oid, 'SELECT')
ORDER BY 1;
