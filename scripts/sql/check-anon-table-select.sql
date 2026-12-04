-- CI Guard (etapa 023, seguimento): tabelas de public legiveis por anon.
-- Comparado com scripts/sql/anon-table-select-baseline.txt (bidirecional).
\set ON_ERROR_STOP on
SELECT c.relname
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND has_table_privilege('anon', c.oid, 'SELECT')
ORDER BY 1;
