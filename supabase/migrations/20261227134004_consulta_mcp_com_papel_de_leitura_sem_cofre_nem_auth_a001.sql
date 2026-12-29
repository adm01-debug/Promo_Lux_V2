-- =============================================================================
-- A-001 (E007) — a consulta MCP passa a rodar com um papel que so' le `public`
-- =============================================================================
-- `run_readonly_query` e' SECURITY DEFINER e o dono era `postgres`, que no banco
-- vivo e' membro de `pg_read_all_data`. A unica barreira contra cofre e auth era
-- uma lista de palavras, e ela nao segura. Medido no Postgres descartavel, todos
-- passavam:
--   * `"auth"."users"` e `"vault".secrets` (nome entre aspas);
--   * `auth/**/.users` (comentario no meio);
--   * `query_to_xml('select secret from vault.secrets', ...)` — a consulta vai
--     dentro de um texto, e o portao apaga textos antes de olhar.
-- O cofre de producao guarda a chave `service_role`.
--
-- Agora o dono da funcao e' `mcp_leitor`, sem login e sem ser membro de nenhum
-- outro papel: SELECT em `public` e o que o PostgreSQL da' a qualquer um
-- (`pg_catalog`, `information_schema`). Dentro de funcao SECURITY DEFINER o
-- PostgreSQL recusa trocar de papel.
-- `BYPASSRLS` porque o diagnostico da plataforma enxerga todas as organizacoes,
-- como antes. A lista de palavras continua na funcao como segunda camada.
--
-- Trocar o dono nao basta: `EXECUTE ... INTO` aceita varias instrucoes, e um
-- `DECLARE ... CURSOR WITH HOLD` so' e' executado no COMMIT, fora da funcao,
-- como `service_role`. Medido: com so' a troca de dono, uma chamada criava o
-- cursor e a seguinte lia a chave do cofre. A consulta passa a ser aberta como
-- cursor da propria funcao, e o PostgreSQL recusa texto com mais de uma
-- instrucao (42P11) antes de executar qualquer uma. O resto do corpo e' o de
-- 20261217230000.
--
-- Trocar o dono tambem nao esconde o que a requisicao deixa em GUC, legivel por
-- qualquer papel. Medido com PostgREST 13.0.4: a consulta devolvia a chave
-- `service_role` inteira, lida de `request.headers`, e o segredo JWT quando o
-- PostgREST tem `app.settings.jwt_secret`. Os GUCs da requisicao sao esvaziados
-- antes de a consulta abrir (`request.jwt.claims` nao e' credencial, vai junto
-- por nao servir a consulta nenhuma).
--
-- E um SELECT grava estado na conexao do pool: `set_config(..., false)` de
-- `row_security` derrubava as requisicoes seguintes de outros usuarios. A
-- consulta roda num subbloco que sempre termina em excecao, o que desfaz todo
-- GUC que ela mudou; o resultado fica na variavel. Advisory lock de sessao nao
-- e' desfeito por isso, nem quando a consulta falha: por isso o
-- `pg_advisory_unlock_all` nos dois caminhos (solta todos os da conexao; o
-- PostgREST nao usa nenhum).
--
-- Muda para quem consulta: deixam de estar ao alcance as funcoes de `public`
-- (execute so' de service_role) e as views `security_invoker` que as chamam; os
-- esquemas `extensions` (inclui `pg_stat_statements` e `pg_trgm`), `storage`,
-- `cron` e `supabase_migrations`; e o texto das consultas de outras sessoes.
-- Nada passa a estar. Nenhum codigo do repositorio depende disso.
--
-- FICA ABERTO, e nao e' resolvido aqui: o pg_net (v0.20.4, a versao de
-- producao) faz `grant all on all tables in schema net to PUBLIC`. Se o banco
-- vivo mantem isso, a consulta ainda le `net.http_request_queue`, onde as
-- rotinas agendadas deixam a chave `service_role` no cabecalho ate o envio.
-- Privilegio de PUBLIC nao se retira de um papel so'. Nao verificado em
-- producao.
--
-- A rota (`mcp-query`, admin de plataforma com service_role) nao muda: mesma
-- assinatura e mesmos privilegios de execucao.
-- =============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mcp_leitor') THEN
    CREATE ROLE mcp_leitor NOLOGIN BYPASSRLS;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.run_readonly_query(query text, max_rows integer DEFAULT 1000)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_sql        text := btrim(coalesce(query, ''));
  v_sem_string text;
  c            refcursor;
  resultado    jsonb;
BEGIN
  v_sql := btrim(rtrim(v_sql, ';'));

  IF v_sql = '' THEN
    RAISE EXCEPTION 'run_readonly_query: consulta vazia' USING ERRCODE = '22023';
  END IF;

  -- Literal de string vira vazio: palavra dentro de string e dado, nao comando.
  v_sem_string := regexp_replace(v_sql, '''(?:[^'']|'''')*''', '''''', 'g');

  -- Portao positivo.
  IF v_sem_string !~* '^(select|with)\s' THEN
    RAISE EXCEPTION 'run_readonly_query: apenas SELECT e WITH sao aceitos'
      USING ERRCODE = '42501';
  END IF;

  -- Portao negativo (qualquer posicao, inclusive dentro de CTE).
  IF v_sem_string ~* '\m(insert|update|delete|merge|drop|truncate|alter|create|grant|revoke|copy|call|vacuum|reindex|refresh|comment|prepare|execute|lock|listen|notify|import|security|do)\M' THEN
    RAISE EXCEPTION 'run_readonly_query: comando de escrita ou DDL nao permitido'
      USING ERRCODE = '42501';
  END IF;

  -- A-001: cofre, autenticacao e catalogo de credenciais ficam fora do alcance,
  -- mesmo para admin de plataforma. SECURITY DEFINER enxerga tudo; o portao
  -- abaixo e o que impede esta rota de virar extrator de segredo.
  IF v_sem_string ~* '\m(vault|auth|pgsodium|supabase_vault)\s*\.'
     OR v_sem_string ~* '\m(decrypted_secrets|pg_authid|pg_shadow|pg_user_mapping|user_mapping_options)\M' THEN
    RAISE EXCEPTION 'run_readonly_query: leitura de cofre, autenticacao ou credencial nao permitida'
      USING ERRCODE = '42501';
  END IF;

  -- Instrucao unica.
  IF v_sem_string ~ ';' THEN
    RAISE EXCEPTION 'run_readonly_query: apenas uma instrucao por chamada'
      USING ERRCODE = '42501';
  END IF;

  -- Defesa principal: em transacao somente leitura o Postgres recusa escrita
  -- mesmo que algo passe pelos portoes acima.
  PERFORM set_config('default_transaction_read_only', 'on', true);
  PERFORM set_config('transaction_read_only', 'on', true);
  PERFORM set_config('statement_timeout', '10000', true);

  -- Subbloco que sempre termina em excecao: desfaz o que a consulta gravou em
  -- GUC. `resultado` e' variavel e sobrevive.
  BEGIN
    -- Cabecalhos (chave service_role), cookies e segredo JWT ficam fora do
    -- alcance da consulta.
    PERFORM set_config('request.headers', '', true);
    PERFORM set_config('request.cookies', '', true);
    PERFORM set_config('request.jwt.claims', '', true);
    PERFORM set_config('app.settings.jwt_secret', '', true);

    -- Cursor, e nao `EXECUTE ... INTO`: cursor so' abre com uma instrucao. Os
    -- portoes de texto acima se confundem com aspas simples dentro de "..." ou
    -- $$...$$; quem garante a instrucao unica e' o PostgreSQL, aqui.
    OPEN c FOR EXECUTE format(
      'SELECT coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb)
         FROM (SELECT * FROM (%s) AS consulta LIMIT %s) AS t',
      v_sql,
      greatest(1, least(coalesce(max_rows, 1000), 10000))
    );
    FETCH c INTO resultado;
    CLOSE c;

    RAISE EXCEPTION USING ERRCODE = 'MCP00';
  EXCEPTION
    WHEN SQLSTATE 'MCP00' THEN
      PERFORM pg_advisory_unlock_all();
    -- `OTHERS` nao pega cancelamento por tempo limite, dai o nome explicito.
    WHEN query_canceled OR OTHERS THEN
      PERFORM pg_advisory_unlock_all();
      RAISE;
  END;

  RETURN coalesce(resultado, '[]'::jsonb);
END;
$function$;

-- Sem ser membro, quem aplica a migration nao consegue entregar a funcao ao
-- papel nem redefini-la depois.
-- O nome do papel vai por extenso: `GRANT ... TO CURRENT_USER` derruba o servidor
-- (SIGSEGV) no supabase/postgres 17.6.1.147, a imagem do projeto.
DO $$
BEGIN
  EXECUTE format('GRANT mcp_leitor TO %I', current_user);
END;
$$;

GRANT USAGE ON SCHEMA public TO mcp_leitor;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO mcp_leitor;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO mcp_leitor;

-- O novo dono precisa de CREATE no esquema so' no instante da troca.
GRANT CREATE ON SCHEMA public TO mcp_leitor;
ALTER FUNCTION public.run_readonly_query(text, integer) OWNER TO mcp_leitor;
REVOKE CREATE ON SCHEMA public FROM mcp_leitor;

COMMENT ON FUNCTION public.run_readonly_query(text, integer) IS
  'Consulta somente leitura para diagnostico, chamada so pela edge mcp-query com service_role. Roda como mcp_leitor, que so le public e catalogos: sem vault nem auth (A-001).';

-- A consulta acima desfaz o que mudou, mas uma variavel customizada criada
-- dentro dela fica como '' (nao volta a NULL). `message_channel_secret` lia o
-- papel com `coalesce` sem `nullif` e passava a recusar o envio agendado
-- (service_role) naquela conexao do pool.
create or replace function public.message_channel_secret(_channel_id uuid)
returns table (
  id uuid,
  organization_id uuid,
  channel text,
  name text,
  account_ref text,
  from_number text,
  is_active boolean,
  secret_plain text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_role text;
begin
  v_role := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  );

  select mc.organization_id into v_org
    from public.message_channels mc
   where mc.id = _channel_id and mc.deleted_at is null;
  if v_org is null then
    return;
  end if;

  if coalesce(v_role, '') <> 'service_role'
     and not public.has_org_role(v_org, auth.uid(), 'manager'::public.app_role) then
    raise exception 'sem permissao para usar a credencial deste canal' using errcode = '42501';
  end if;

  return query
    select mc.id, mc.organization_id, mc.channel, mc.name, mc.account_ref,
           mc.from_number, mc.is_active,
           pgp_sym_decrypt(decode(mc.secret_ciphertext, 'base64'), public.message_channel_passphrase())
      from public.message_channels mc
     where mc.id = _channel_id and mc.deleted_at is null;
end;
$$;
