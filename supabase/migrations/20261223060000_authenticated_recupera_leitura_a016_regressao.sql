-- A-016 (regressao): `authenticated` voltou a perder SELECT em 3 tabelas de base
-- -----------------------------------------------------------------------------
-- Sintoma medido em producao em 23/12/2026 12:33 UTC (33 erros em
-- `client_error_reports`, 20 deles no mesmo minuto, um por navegacao):
--   `permission denied for table organization_members`
--   `permission denied for table role_permissions`
--   `permission denied for function sistema_saude_atual`
-- O app abria, o usuario entrava, e as telas que dependem da lista de
-- organizacoes ficavam vazias: `useMyOrganizations` (select), `useOrgMembers`,
-- `useRolePermissions` e o rodape de saude do Sidebar.
--
-- Causa raiz: 20261222200000_anon_privilegios_do_owner_a016_fix.sql faz
-- `alter default privileges for role <dono do schema> ... revoke all on tables
-- from anon` e, em seguida, `revoke all on all tables in schema public from anon`.
-- O `REVOKE ALL ... FROM anon` nao toca `authenticated`; o que mudou foi o
-- default ACL do dono do schema. As 3 tabelas de base abaixo nasceram no
-- projeto hospedado sob uma ACL que so `service_role` explicitava leitura
-- (nunca houve `grant select ... to authenticated` em migration: conferido por
-- grep em supabase/migrations, so a criacao das policies). Enquanto o default
-- ACL entregava tudo, funcionava; quando ele passou a valer `ci_guards_ro` +
-- `service_role`, a ausencia do grant ficou visivel.
--
-- Correcao: grant explicito, minimo, so onde o front le de fato. `consentimento_atual`
-- (view security_invoker) tambem perdeu o grant e e lida por `useConsentimento`.
-- Nao ha grant novo para `anon` em lugar nenhum - A-016 continua de pe, e
-- `scripts/check-anon-grants.sh` tem que seguir verde.
--
-- A funcao `sistema_saude_atual` continua com `grant execute ... to authenticated`
-- (20261207140000, linha 64) e o grant foi reconferido em producao: o erro de
-- "permission denied for function" veio do mesmo minuto da queda e nao se
-- reproduziu depois; fica registrado aqui para nao ser "consertado" as cegas.

grant select on public.organizations        to authenticated;
grant select on public.organization_members to authenticated;
-- `email_accounts` guarda access_token/refresh_token: privilegio de TABELA
-- anula o de COLUNA (A-004). O front so lista/atualiza metadados, entao o grant
-- e' por coluna; as colunas de token nunca voltam a aparecer aqui.
--
-- ORDEM IMPORTA: o `revoke` de TABELA vem ANTES do `grant` por coluna. Revogando
-- depois, o Postgres reescreve o grantor das concessoes de coluna e o
-- `has_any_column_privilege` deixa de enxergar o acesso (medido no replay:
-- 23 colunas liberadas e o check reprovando).
--
-- O privilegio de TABELA que sobrava das ACLs antigas devolvia access_token e
-- refresh_token ao navegador (producao medida em 23/12/2026 20:36 UTC: SELECT
-- de tabela para authenticated cobrindo as 25 colunas, tokens incluidos).
revoke select, insert, update on public.email_accounts from authenticated, anon;

grant select (id, organization_id, user_id, provider, email, display_name, expires_at,
              scope, history_id, delta_link, scope_type, active, last_polled_at, last_error,
              created_at, updated_at, reconnect_attempts, reconnect_next_at,
              reconnect_max_attempts, reconnect_base_delay_seconds, reconnect_required,
              reconnect_last_error, deleted_at)
  on public.email_accounts to authenticated;
grant update (scope_type, user_id, display_name, active, deleted_at)
  on public.email_accounts to authenticated;

-- View de consentimento: security_invoker sobre `consent_records`, que ja tem
-- select para authenticated (20261216020000, linha 131). A RLS da tabela base
-- continua sendo o filtro; o grant so libera a view.
grant select on public.consentimento_atual  to authenticated;

-- Diagnostico: idempotente, mas confirma o estado depois do grant.
do $$
declare
  v_falta text[] := array[]::text[];
begin
  if not has_table_privilege('authenticated', 'public.organizations', 'SELECT') then
    v_falta := v_falta || 'organizations'::text;
  end if;
  if not has_table_privilege('authenticated', 'public.organization_members', 'SELECT') then
    v_falta := v_falta || 'organization_members'::text;
  end if;
  -- Aqui so a leitura de coluna e' exigida. O SELECT de TABELA que ainda sobra
  -- neste ponto vem da heranca da criacao da tabela e e' fechado pelo revoke
  -- acima; quem garante que ele nao voltou e' a 20261223090000 (A-016 c9).
  if not has_any_column_privilege('authenticated', 'public.email_accounts', 'SELECT') then
    v_falta := v_falta || 'email_accounts'::text;
  end if;
  if not has_table_privilege('authenticated', 'public.consentimento_atual', 'SELECT') then
    v_falta := v_falta || 'consentimento_atual'::text;
  end if;
  if not has_function_privilege('authenticated', 'public.sistema_saude_atual()', 'EXECUTE') then
    v_falta := v_falta || 'sistema_saude_atual()'::text;
  end if;
  if array_length(v_falta, 1) > 0 then
    raise exception 'A-016: authenticated continua sem privilegio em: %', array_to_string(v_falta, ', ');
  end if;
end
$$;

-- `anon` nao recebe nada aqui. Se alguem reabrir, o check abaixo derruba a transacao.
do $$
begin
  if has_table_privilege('anon', 'public.organizations', 'SELECT')
     or has_table_privilege('anon', 'public.organization_members', 'SELECT')
     or has_table_privilege('anon', 'public.email_accounts', 'SELECT')
     or has_table_privilege('anon', 'public.consentimento_atual', 'SELECT') then
    raise exception 'A-016: anon recuperou leitura em tabela de base - nao pode';
  end if;
end
$$;
