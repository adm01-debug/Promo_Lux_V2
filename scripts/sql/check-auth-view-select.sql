-- CI Guard (A-016, regressao de 23/12/2026): views de public que o usuario
-- logado DEIXOU de poder ler, comparadas com
-- scripts/sql/auth-view-select-required.txt (bidirecional).
-- Os nomes exigidos sao lidos de scripts/sql/auth-view-select-required.txt pelo
-- guard check-auth-grants.sh e injetados aqui via -v views=... para nao
-- duplicar a lista em SQL.
\set ON_ERROR_STOP on
CREATE TEMP TABLE exigidas(nome text) ON COMMIT DROP;
INSERT INTO exigidas(nome)
SELECT unnest(string_to_array(:'views', ','));

ANALYZE exigidas;

SELECT e.nome || ':zumbi' AS desvio
FROM exigidas e
WHERE to_regclass('public.' || e.nome) IS NULL
UNION ALL
SELECT e.nome || ':falta' AS desvio
FROM exigidas e
WHERE to_regclass('public.' || e.nome) IS NOT NULL
  AND NOT has_table_privilege('authenticated', to_regclass('public.' || e.nome), 'SELECT')
ORDER BY 1;
