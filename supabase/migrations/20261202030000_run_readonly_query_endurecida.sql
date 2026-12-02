-- ---------------------------------------------------------------------------
-- Endurece public.run_readonly_query (etapas 027/029).
--
-- A versao publicada em 20261130060000 usa `SET TRANSACTION READ ONLY` dentro
-- do corpo PL/pgSQL. `SET TRANSACTION` so e aceito antes da primeira consulta
-- da transacao; dentro de uma funcao chamada por RPC a transacao ja esta em
-- curso, entao a linha levanta erro e o canal de consulta para de responder.
-- Troca por `set_config(..., is_local => true)`, que e legal dentro de funcao
-- e tem o mesmo efeito (vale ate o fim da transacao).
--
-- Acrescenta as tres defesas que a implementacao alternativa da PR #245 tinha
-- e esta nao: portao positivo (a instrucao precisa comecar por SELECT/WITH),
-- portao negativo (nenhuma palavra de escrita ou DDL em qualquer posicao,
-- inclusive dentro de CTE) e instrucao unica (`SELECT 1; DELETE FROM x` passa
-- pelo portao positivo). Literal de string e removido antes das checagens,
-- para que `select 'delete'` continue valendo.
--
-- Mantem nome, assinatura e grants de 20261130060000: o gateway
-- supabase/functions/mcp-query/index.ts continua chamando run_readonly_query.
-- ---------------------------------------------------------------------------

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

COMMENT ON FUNCTION public.run_readonly_query(text, integer) IS
  'Consulta de leitura do gateway mcp-query. Portao positivo + negativo, instrucao unica e transacao READ ONLY por set_config (etapas 027/029).';

REVOKE ALL ON FUNCTION public.run_readonly_query(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.run_readonly_query(text, integer) TO service_role;
