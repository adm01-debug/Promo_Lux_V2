-- R1.2 — tabelas com RLS ligado e nenhuma policy ficavam com GRANT de
-- authenticated, ou seja, o acesso era negado só por acidente (RLS sem policy).
-- Aqui o desenho fica explícito:
--   * health_checks: leitura do painel de status para qualquer membro;
--   * cnpj_enrich_cache / cnpj_enrich_rate_state: so service_role (sao cache e
--     rate-limit dos workers de enriquecimento) — revogamos o grant;
--   * qa_ingest_tokens / oauth_state_nonces / cron_*: ja sem grant nenhum.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'health_checks'
  ) AND NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'health_checks'
  ) THEN
    EXECUTE 'CREATE POLICY "health_checks_select_authenticated" ON public.health_checks
             FOR SELECT TO authenticated USING (true)';
  END IF;
END $$;

REVOKE INSERT, UPDATE, DELETE ON public.health_checks FROM authenticated;
GRANT SELECT ON public.health_checks TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='cnpj_enrich_cache') THEN
    REVOKE ALL ON public.cnpj_enrich_cache FROM anon, authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='cnpj_enrich_rate_state') THEN
    REVOKE ALL ON public.cnpj_enrich_rate_state FROM anon, authenticated;
  END IF;
END $$;
