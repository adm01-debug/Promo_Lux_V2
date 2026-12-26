-- CI Guard (E124 / A-123): visao de public sem security_invoker roda com o
-- privilegio do DONO e passa por cima da RLS das tabelas que le.
-- Comparado com scripts/sql/view-security-definer-allowlist.txt (bidirecional).
-- Sem filtro por grant de proposito: os default privileges mudam, e uma visao
-- sem grant hoje vira exposta com um unico GRANT que nenhum guard ligaria a ela.
\set ON_ERROR_STOP on
SELECT c.relname
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'v'
  -- O Postgres guarda o valor como foi escrito (true/on/1/yes); o cast cobre todos.
  AND NOT EXISTS (
    SELECT 1 FROM pg_options_to_table(c.reloptions) o
    WHERE o.option_name = 'security_invoker' AND o.option_value::boolean
  )
  -- Visao instalada por extensao nao e do projeto.
  AND NOT EXISTS (
    SELECT 1 FROM pg_depend d
    WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e'
  )
ORDER BY 1;
