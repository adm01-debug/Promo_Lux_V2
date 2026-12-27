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
$function$
