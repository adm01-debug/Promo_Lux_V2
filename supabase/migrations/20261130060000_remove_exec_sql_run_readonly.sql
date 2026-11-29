-- ============================================================================
-- Etapa 029 -- remove exec_sql (RCE em producao, achado G11-1)
--
-- exec_sql(text) nunca foi versionada: foi criada direto em producao e so
-- aparecia nesta lista de drift (20261124070000, linha 367) como "nao
-- versionada de proposito". A migration 20261113185209 revogou o EXECUTE de
-- PUBLIC/anon/authenticated, mas REVOKE nao alcanca a service_role -- e o
-- gateway mcp-query chamava justamente com essa chave.
--
-- Substituida por run_readonly_query(text), que roda com SET TRANSACTION READ
-- ONLY: mesmo que a string chegue comando de escrita, o proprio Postgres
-- recusa. A validacao de forma (somente SELECT/WITH/EXPLAIN, uma instrucao)
-- continua no gateway, em supabase/functions/mcp-query/index.ts.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.run_readonly_query(query text, max_rows integer DEFAULT 1000)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  resultado jsonb;
BEGIN
  IF query IS NULL OR btrim(query) = '' THEN
    RAISE EXCEPTION 'run_readonly_query: consulta vazia';
  END IF;

  -- Segunda barreira: leitura apenas, independente do chamador.
  SET TRANSACTION READ ONLY;

  EXECUTE format(
    'SELECT coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb)
       FROM (SELECT * FROM (%s) AS consulta LIMIT %s) AS t',
    query,
    greatest(1, least(coalesce(max_rows, 1000), 10000))
  )
  INTO resultado;

  RETURN coalesce(resultado, '[]'::jsonb);
END;
$function$;

COMMENT ON FUNCTION public.run_readonly_query(text, integer) IS
  'Executa consulta de leitura para o gateway mcp-query. READ ONLY explicito. Substitui exec_sql (etapa 029).';

REVOKE ALL ON FUNCTION public.run_readonly_query(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.run_readonly_query(text, integer) TO service_role;

-- exec_sql: DROP de verdade. O REVOKE anterior nao afetava a service_role.
DROP FUNCTION IF EXISTS public.exec_sql(text);
DROP FUNCTION IF EXISTS public.exec_sql(text, integer);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
             WHERE n.nspname = 'public' AND p.proname = 'exec_sql') THEN
    RAISE EXCEPTION 'exec_sql ainda existe: a remocao falhou';
  END IF;
  RAISE NOTICE 'exec_sql removida; run_readonly_query publicada';
END $$;