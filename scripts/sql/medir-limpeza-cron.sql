-- =============================================================================
-- Etapa 250 — Rotinas de limpeza agendadas no banco (pg_cron). SÓ LEITURA.
-- =============================================================================
-- Roda separado porque `cron.job` só é legível por quem tem permissão no
-- schema `cron`; o wrapper confere antes de chamar este arquivo.
-- =============================================================================

\echo ''
\echo '=== 5. Jobs de cron que apagam dado ======================================='

SELECT
  jobname        AS job,
  schedule       AS agenda,
  active         AS ativo,
  left(command, 160) AS comando
FROM cron.job
WHERE command ~* '(delete|truncate|purge|cleanup|retention|retencao)'
ORDER BY jobname;

\echo ''
\echo '=== 6. Todos os jobs de cron (para cruzar com as maiores relacoes) ========'

SELECT
  jobname        AS job,
  schedule       AS agenda,
  active         AS ativo,
  left(command, 160) AS comando
FROM cron.job
ORDER BY jobname;
