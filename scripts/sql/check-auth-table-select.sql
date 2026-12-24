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
  -- `email_accounts` e' de proposito so de COLUNA (A-004): tem access_token e
  -- refresh_token, e privilegio de tabela devolveria os dois ao navegador.
  -- Para ela basta o resto do contrato: leitura de coluna de metadado.
  AND NOT (
    has_table_privilege('authenticated', to_regclass('public.' || e.tabela), 'SELECT')
    OR (e.tabela = 'email_accounts'
        AND has_any_column_privilege('authenticated', to_regclass('public.email_accounts'), 'SELECT'))
  )
ORDER BY 1;
