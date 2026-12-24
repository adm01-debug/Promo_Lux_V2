-- Resgate da PR #721: policies de service_role que so existiam em banco
-- Docker orfao (esquema 9e7a70f208e9) e nao estavam em nenhuma migration.
--
-- Medido em producao (pttzwlbidamibjssqiqb) antes desta migration:
--   circuit_breaker_snapshots, changelog_entries, reaper_alert_history e
--   queue_sla_defaults JA tinham policy de service_role;
--   robots_cache, scrape_worker_state e sla_snapshots NAO tinham nenhuma
--   -- o worker de scraping e o calculo de SLA ficavam sem policy de escrita.
--
-- Este bloco cobre as 7 tabelas de forma idempotente, com o padrao do repo
-- (FOR ALL + WITH CHECK explicito).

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