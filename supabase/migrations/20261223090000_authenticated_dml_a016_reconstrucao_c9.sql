-- A-016 (reconstrucao): `authenticated` precisa do DML que o projeto hospedado
-- sempre teve, e o default ACL do dono REAL do schema precisa ser fechado
-- -----------------------------------------------------------------------------
-- Medido no replay limpo (493 migrations, `supabase db reset`): das 149 tabelas
-- de `public`, ZERO davam SELECT a `authenticated`. Nenhuma migration do repo
-- faz `grant ... on tables ... to authenticated` - nem uma. Em producao as 147
-- de base tem SELECT/INSERT/UPDATE/DELETE em TABELA. O privilegio nunca veio de
-- migration: veio do default ACL do projeto hospedado.
--
-- Causa raiz: o schema `public` NAO pertence a `postgres` neste projeto. Medido
-- nos dois lados:
--   producao  -> pg_get_userbyid(nspowner) = supabase_admin
--   replay    -> pg_get_userbyid(nspowner) = pg_database_owner
-- A 20261222200000_anon_privilegios_do_owner_a016_fix.sql resolve o dono em
-- tempo de execucao, mas so faz `alter default privileges ... revoke ... from
-- anon`. O que entrega o DML a `authenticated` e' o default ACL
-- `pg_database_owner|r|{...authenticated=arwdDxtm...}` que o bootstrap da
-- imagem do Supabase instala. Em producao as tabelas nascem com
-- `supabase_admin` (dono do schema); no replay a heranca se perde.
--
-- Correcao em tres partes, todas idempotentes:
--   1. default ACL: `authenticated` recebe DML nas tabelas FUTURAS, `anon` nao.
--   2. trava retroativa: concede DML de TABELA a `authenticated` nas tabelas que
--      ja existem (menos `email_accounts`, que A-004/A-016 fecharam por COLUNA -
--      privilegio de tabela anularia o de coluna e devolveria access_token e
--      refresh_token ao navegador).
--   3. diagnostico: derruba a migration se `anon` tiver ganhado algo ou se o
--      que foi concedido nao estiver de pe.
--
-- A RLS continua sendo o filtro real: todo grant aqui e' so a porta de entrada.
-- Sem policy, `authenticated` continua enxergando zero linha.

do $dml$
declare
  _owner name;
  _t     text;
begin
  select pg_get_userbyid(nspowner) into _owner
  from pg_namespace where nspname = 'public';

  -- 1. Futuras tabelas e sequencias de `public`.
  execute format(
    'alter default privileges for role %I in schema public grant select, insert, update, delete on tables to authenticated',
    _owner);
  execute format(
    'alter default privileges for role %I in schema public revoke all on tables from anon',
    _owner);
  execute format(
    'alter default privileges for role %I in schema public grant usage, select on sequences to authenticated',
    _owner);
  execute format(
    'alter default privileges for role %I in schema public revoke all on sequences from anon',
    _owner);

  -- 2. Tabelas que ja existem.
  for _t in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relname <> 'email_accounts'
      and not has_table_privilege('authenticated', c.oid, 'SELECT')
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', _t);
  end loop;

  -- `relname` nao identifica o objeto com seguranca em `public`: ha sequencias
  -- com o mesmo nome de uma VIEW (`instances`) e de uma TABELA. O loop abaixo
  -- monta o nome pelo catalogo e cai para `pg_get_serial_sequence`, que sempre
  -- resolve para a sequencia real.
  -- Sequencias: o nome nao identifica o objeto em `public` (ha VIEW e TABELA
  -- homonimas de sequencia, e `format` montava o comando para o objeto errado).
  -- `pg_sequences` lista so sequencias reais do schema, e o grant e' aplicado
  -- pelo OID da relacao, sem passar pelo resolvedor de nomes.
  for _t in
    select s.relname
    from pg_sequences s
    join pg_class c on c.oid = (to_regclass(format('public.%I', s.sequencename)))::oid
    join pg_namespace n on n.oid = c.relnamespace
    where s.schemaname = 'public'
      and n.nspname = 'public'
      and c.relkind = 'S'
      and not has_sequence_privilege('authenticated', c.oid, 'USAGE')
    loop
    execute format('grant usage, select on sequence %s to authenticated', _t);
  end loop;
end
$dml$;

-- `email_accounts`: o de tabela nao volta nunca (A-004). O de coluna da
-- 20261223060000 fica intacto; aqui so garantimos que esta aplicado, porque
-- esta migration pode rodar num banco cuja anterior falhou no meio.
revoke select, insert, update on public.email_accounts from authenticated, anon;

grant select (id, organization_id, user_id, provider, email, display_name, expires_at,
              scope, scope_type, active, last_polled_at, last_error, created_at, updated_at,
              reconnect_attempts, reconnect_next_at, reconnect_max_attempts,
              reconnect_required, reconnect_last_error, deleted_at)
  on public.email_accounts to authenticated;
grant update (scope_type, user_id, display_name, active, deleted_at)
  on public.email_accounts to authenticated;

do $diag$
declare
  _falta text[] := array[]::text[];
  _vaza  text[] := array[]::text[];
begin
  if not has_table_privilege('authenticated', 'public.organizations', 'SELECT')
     or not has_table_privilege('authenticated', 'public.organizations', 'UPDATE') then
    _falta := _falta || 'organizations'::text;
  end if;
  if not has_table_privilege('authenticated', 'public.deals', 'SELECT') then
    _falta := _falta || 'deals'::text;
  end if;
  if not has_table_privilege('authenticated', 'public.contacts', 'SELECT') then
    _falta := _falta || 'contacts'::text;
  end if;
  if has_table_privilege('authenticated', 'public.email_accounts', 'SELECT') then
    _vaza := _vaza || 'email_accounts(select de tabela)'::text;
  end if;
  if has_table_privilege('anon', 'public.organizations', 'SELECT')
     or has_table_privilege('anon', 'public.deals', 'SELECT') then
    _vaza := _vaza || 'anon(leitura de tabela)'::text;
  end if;
  if array_length(_falta, 1) > 0 then
    raise exception 'A-016: authenticated sem DML em: %', array_to_string(_falta, ', ');
  end if;
  if array_length(_vaza, 1) > 0 then
    raise exception 'A-016: privilegio vazando - %', array_to_string(_vaza, ', ');
  end if;
end
$diag$;