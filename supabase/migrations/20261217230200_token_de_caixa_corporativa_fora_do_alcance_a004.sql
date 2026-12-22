-- =============================================================================
-- A-004 — chaves da caixa de e-mail corporativa saem do alcance dos membros
-- =============================================================================
-- Achado: `email_accounts` guarda `access_token` e `refresh_token` do Gmail /
-- Microsoft. A policy de leitura libera a linha inteira para qualquer MEMBRO da
-- organização quando a caixa é compartilhada
-- (`scope_type = 'organization' AND is_org_member(...)`). RLS é por linha, não
-- por coluna: bastava pedir as colunas de token pela API para sair com a chave
-- da caixa corporativa — e com ela dá para ler e enviar e-mail em nome da
-- empresa, fora de qualquer tela e de qualquer auditoria do produto.
--
-- Correção pela única porta que o Postgres oferece para isto: privilégio de
-- COLUNA. Detalhe que decide o conserto: revogar a coluna NÃO subtrai de um
-- privilégio de TABELA — `GRANT SELECT ON tabela` já vale para toda coluna,
-- presente e futura. Por isso o privilégio de tabela sai e volta coluna a
-- coluna, sem as duas de token. Medido no Postgres descartável: só com o
-- REVOKE de coluna, o membro continuava lendo `access_token`.
--
-- `service_role` (as edge functions que de fato usam o token:
-- campaign-dispatch, email-poll-replies, email-oauth-callback,
-- email-oauth-disconnect, send-scheduled-reports, salesforce-sync) continua com
-- tudo. Pedir a coluna pela API passa a responder 42501.
--
-- Preço desta escolha, registrado de propósito: coluna NOVA nesta tabela nasce
-- sem privilégio para `authenticated` e some da API até ganhar o GRANT. O guard
-- `npm run test:auth-gates` (bloco 14) falha quando isso acontece, e também se
-- alguém devolver o privilégio de tabela.
--
-- Por que não quebra a tela: `EmailAccountsPanel.tsx:68-70` lista colunas
-- explícitas e nenhuma delas é token; a conversão de escopo (`:209-213`) faz
-- `update({scope_type,user_id}).select("id")`; a lixeira usa as RPCs
-- `lixeira_*` (SECURITY DEFINER); e o histórico (`useEmailAccountAuditLog.ts:58`)
-- usa os NOMES dos campos vindos de `audit_logs`, cujo gatilho já redige valor
-- de token (`20261125160000_auditoria_tabelas_criticas.sql:33`).
--
-- `expires_at`, `history_id` e `delta_link` continuam legíveis: não são segredo
-- e a tela usa `expires_at` para avisar que a conexão vai expirar.
--
-- ⚠️ Merge em `main` aplica em produção pelo Supabase Branching. Decisão do dono.
-- =============================================================================

REVOKE SELECT, INSERT, UPDATE ON public.email_accounts FROM authenticated;
REVOKE SELECT, INSERT, UPDATE ON public.email_accounts FROM anon;

-- DELETE continua de tabela (nao existe DELETE por coluna) e segue regido pela
-- policy "Delete email accounts by scope".
GRANT SELECT (
    id,
    organization_id,
    user_id,
    provider,
    email,
    display_name,
    expires_at,
    scope,
    history_id,
    delta_link,
    last_polled_at,
    last_error,
    active,
    created_at,
    updated_at,
    scope_type,
    reconnect_attempts,
    reconnect_next_at,
    reconnect_max_attempts,
    reconnect_base_delay_seconds,
    reconnect_required,
    reconnect_last_error,
    deleted_at
  ) ON public.email_accounts TO authenticated;

GRANT INSERT (
    id,
    organization_id,
    user_id,
    provider,
    email,
    display_name,
    expires_at,
    scope,
    history_id,
    delta_link,
    last_polled_at,
    last_error,
    active,
    created_at,
    updated_at,
    scope_type,
    reconnect_attempts,
    reconnect_next_at,
    reconnect_max_attempts,
    reconnect_base_delay_seconds,
    reconnect_required,
    reconnect_last_error,
    deleted_at
  ) ON public.email_accounts TO authenticated;

GRANT UPDATE (
    id,
    organization_id,
    user_id,
    provider,
    email,
    display_name,
    expires_at,
    scope,
    history_id,
    delta_link,
    last_polled_at,
    last_error,
    active,
    created_at,
    updated_at,
    scope_type,
    reconnect_attempts,
    reconnect_next_at,
    reconnect_max_attempts,
    reconnect_base_delay_seconds,
    reconnect_required,
    reconnect_last_error,
    deleted_at
  ) ON public.email_accounts TO authenticated;

COMMENT ON COLUMN public.email_accounts.access_token IS
  'Token OAuth da caixa. Somente service_role le ou escreve: authenticated/anon nao tem privilegio nesta coluna (A-004).';
COMMENT ON COLUMN public.email_accounts.refresh_token IS
  'Refresh token OAuth da caixa. Somente service_role le ou escreve (A-004).';
