-- Etapa 285 (achado da suite de garantias de acesso) — fecha os dois objetos que
-- o papel `anon` ainda alcancava em producao. Issue #402.
--
-- Evidencia (run 46898108685, job "E2E (Playwright)", passo da etapa 285, falando
-- com a Data API de producao com a chave publicavel):
--   "Esperava RLS bloquear anon em health_checks, mas retornou linhas"
--   "Esperava erro ao anon executar dlq_health_metrics"
-- Os outros 76 casos passaram: nenhuma tabela multi-inquilino vaza. O problema
-- era pontual nesses dois objetos de infraestrutura.
--
-- 1) public.health_checks
--    A policy "Public can view health status" (recriada em
--    20261124060000_baseline_drift_indexes_policies_triggers.sql:61-62) libera
--    SELECT para o papel `public`, logo para `anon`. Nada no repositorio le essa
--    tabela como anonimo: quem escreve nela e a edge function `health`
--    (supabase/functions/health/index.ts:62-63) com SUPABASE_SERVICE_ROLE_KEY, que
--    ignora RLS; a pagina publica /status le `get_public_status()` e
--    `get_public_uptime()`, que sao SECURITY DEFINER e nao dependem do grant de
--    `anon` na tabela. A leitura para usuario logado continua pela policy
--    "Authenticated users can view health checks"
--    (20260513142941_0c428fd9-e0be-42ff-b2ac-61530544e704.sql:36-37).
--    Deixar a policy publica so expunha o historico de health check do sistema
--    para qualquer um na internet, porque o repositorio e publico e a chave
--    publicavel vai no bundle.
--
-- 2) public.dlq_health_metrics()
--    O repositorio ja mandava revogar de `anon`
--    (20260713105447_...sql:10 revoga de todas as funcoes e reconcede so a
--    `authenticated` na linha 19), mas em producao a funcao executa para `anon`:
--    desvio entre banco e ledger. Reafirmado aqui de forma idempotente.

-- 1) health_checks: nada de leitura anonima
DROP POLICY IF EXISTS "Public can view health status" ON public.health_checks;
REVOKE SELECT ON TABLE public.health_checks FROM anon;

-- 2) dlq_health_metrics: anon nao executa
REVOKE EXECUTE ON FUNCTION public.dlq_health_metrics() FROM anon;
REVOKE EXECUTE ON FUNCTION public.dlq_health_metrics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.dlq_health_metrics() TO authenticated;
GRANT EXECUTE ON FUNCTION public.dlq_health_metrics() TO service_role;

COMMENT ON TABLE public.health_checks IS
  'Historico de health check do sistema. Escrita: edge function health (service_role). Leitura: apenas usuario autenticado — o papel anon perdeu SELECT na etapa 285 (issue #402); a pagina publica /status usa get_public_status()/get_public_uptime().';
