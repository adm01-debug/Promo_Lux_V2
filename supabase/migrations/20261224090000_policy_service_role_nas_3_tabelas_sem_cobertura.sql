-- Resgate do trabalho do agente que ficou so em banco Docker orfao
-- (esquema 9e7a70f208e9, docs/resgate-bd-docker) e nunca entrou na main.
--
-- Medido em producao (pttzwlbidamibjssqiqb) em 2026-12-24:
--   circuit_breaker_snapshots, changelog_entries, reaper_alert_history e
--   queue_sla_defaults JA tinham policy de service_role;
--   robots_cache, scrape_worker_state e sla_snapshots tinham apenas policy de
--   leitura para `authenticated`, nenhuma para service_role.
--
-- Efeito real: service_role tem rolbypassrls = true (medido), entao NADA esta
-- quebrado hoje -- o worker de scraping e o calculo de SLA escrevem por
-- bypass, nao por policy. Esta migration alinha as tres tabelas ao padrao das
-- outras 40 do projeto e evita quebra silenciosa se o bypass for revogado.
--
-- Forma exigida por scripts/check-migrations.sh: DROP IF EXISTS + CREATE, sem
-- guarda por pg_policies/policyname.

DROP POLICY IF EXISTS "robots_cache_svc" ON public.robots_cache;
CREATE POLICY "robots_cache_svc"
ON public.robots_cache FOR ALL TO service_role
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "scrape_worker_state_svc" ON public.scrape_worker_state;
CREATE POLICY "scrape_worker_state_svc"
ON public.scrape_worker_state FOR ALL TO service_role
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "sla_snapshots_svc" ON public.sla_snapshots;
CREATE POLICY "sla_snapshots_svc"
ON public.sla_snapshots FOR ALL TO service_role
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "queue_sla_defaults_svc" ON public.queue_sla_defaults;
CREATE POLICY "queue_sla_defaults_svc"
ON public.queue_sla_defaults FOR ALL TO service_role
USING (true) WITH CHECK (true);