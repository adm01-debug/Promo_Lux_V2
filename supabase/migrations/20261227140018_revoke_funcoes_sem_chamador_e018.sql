-- E018 (A-166): a revisao da E017 achou 9 funcoes SECURITY DEFINER abertas a
-- `authenticated` sem nenhum chamador -- nem tela, nem funcao do servidor, nem
-- politica, visao, padrao de coluna ou funcao que rode com o papel do usuario.
-- Deixam de ser RPC. Chamadas entre funcoes SECURITY DEFINER rodam como o dono e
-- nao mudam; service_role segue com EXECUTE.
--
-- Volta atras (por funcao):
--   GRANT EXECUTE ON FUNCTION public.<nome>(<argumentos>) TO authenticated;

DO $$
DECLARE
  v_nomes text[] := ARRAY[
    'api_latency_percentiles',
    'audit_stream_set_active',
    'can_access',
    'dlq_top_reasons',
    'enqueue_scrape_task',
    'get_hubspot_api_key',
    'is_service_role',
    'seed_default_lost_reasons',
    'workflow_run_aguardando'
  ];
  v_f record;
  v_abertas text;
BEGIN
  FOR v_f IN
    SELECT p.oid::regprocedure AS assinatura
      FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.proname = ANY (v_nomes)
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', v_f.assinatura);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', v_f.assinatura);
  END LOOP;

  -- Grant herdado de outro papel: avisa sem travar as migrations seguintes; o
  -- scripts/check-security-definer.sh reprova a diferenca.
  SELECT string_agg(p.oid::regprocedure::text, ', ')
    INTO v_abertas
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.proname = ANY (v_nomes)
     AND has_function_privilege('authenticated', p.oid, 'EXECUTE');
  IF v_abertas IS NOT NULL THEN
    RAISE WARNING 'E018: ainda executaveis por authenticated: %', v_abertas;
  END IF;
END
$$;
