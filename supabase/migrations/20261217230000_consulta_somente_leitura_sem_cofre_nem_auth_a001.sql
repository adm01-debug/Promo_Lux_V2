-- =============================================================================
-- A-001 (crítica) — a consulta SQL de leitura para de alcançar cofre e auth
-- =============================================================================
-- `public.run_readonly_query` é SECURITY DEFINER: roda como dono do banco, então
-- enxerga TUDO — inclusive `vault.decrypted_secrets` (cofre de chaves e cookies
-- dos clientes), `auth.users`/`auth.refresh_tokens` (lista de usuários e tokens
-- de sessão) e `pg_authid` (hash de senha dos papéis do Postgres). O portão
-- negativo só barrava escrita e DDL; ler o cofre passava limpo.
--
-- A rota que chama (`supabase/functions/mcp-query/index.ts`) passou a exigir
-- admin de plataforma no mesmo PR, mas defesa em profundidade: a função não
-- deve entregar segredo nem para quem entra pela porta certa. Diagnóstico é
-- para olhar dado de negócio e catálogo, não para extrair credencial.
--
-- O que continua permitido: `public.*`, `pg_catalog` e `information_schema` —
-- é o que o diagnóstico usa de verdade.
--
-- Referência de esquema qualificado: com `search_path = public, pg_temp`, uma
-- tabela sem esquema NUNCA resolve para `auth`/`vault`; por isso o bloqueio
-- olha a forma `esquema.` em vez da palavra solta (senão barraria
-- `public.vault_cookie_snapshots`, que é só métrica de saúde do cookie).
-- =============================================================================

CREATE OR REPLACE FUNCTION public.run_readonly_query(query text, max_rows integer DEFAULT 1000)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_sql        text := btrim(coalesce(query, ''));
  v_sem_string text;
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

  EXECUTE format(
    'SELECT coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb)
       FROM (SELECT * FROM (%s) AS consulta LIMIT %s) AS t',
    v_sql,
    greatest(1, least(coalesce(max_rows, 1000), 10000))
  )
  INTO resultado;

  RETURN coalesce(resultado, '[]'::jsonb);
END;
$function$;

REVOKE ALL ON FUNCTION public.run_readonly_query(text, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.run_readonly_query(text, integer) TO service_role;

COMMENT ON FUNCTION public.run_readonly_query(text, integer) IS
  'Consulta somente leitura para diagnostico, chamada so pela edge mcp-query com service_role. Aceita SELECT/WITH de instrucao unica e recusa escrita, DDL e leitura de vault/auth/pg_authid (A-001).';
