-- CI Guard (A-016, regressao de 23/12/2026): tabelas de public que o usuario
-- logado DEIXOU de poder ler.
-- Saida: uma linha "<tabela>" por regressao. Vazio = contrato cumprido.
--
-- Por que so as tabelas exigidas (e nao o schema inteiro): tabela de
-- infraestrutura nasce fechada de proposito (cron_http_archive, rate limits,
-- nonces) e o baseline invertido seria uma lista de ~150 linhas para manter a
-- cada tabela nova. O contrato que importa e o que o front consome.
\set ON_ERROR_STOP on
WITH exigidas(tabela) AS (
  VALUES
    -- shell e sessao: useMyOrganizations, useOrgMembers, useRolePermissions
    ('organizations'),
    ('organization_members'),
    ('role_permissions'),
    ('profiles'),
    ('organization_invites'),
    -- caixa de entrada: useEmailAccounts
    ('email_accounts'),
    -- LGPD: useConsentimento le a view, mas a escrita vai na tabela base
    ('consent_records'),
    -- nucleo do CRM
    ('companies'),
    ('stakeholders'),
    ('deals'),
    ('deal_stages'),
    ('activities'),
    ('tasks'),
    ('campaigns'),
    ('intent_signals')
)
SELECT e.tabela
FROM exigidas e
WHERE to_regclass('public.' || e.tabela) IS NOT NULL
  AND NOT has_table_privilege('authenticated', to_regclass('public.' || e.tabela), 'SELECT')
ORDER BY 1;
