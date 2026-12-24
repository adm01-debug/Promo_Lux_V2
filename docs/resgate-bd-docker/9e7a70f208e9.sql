-- Resgatado de banco Docker orfao (esquema 9e7a70f208e9); NAO e migration.
-- Itens: POLICY:circuit_breaker_snapshots_svc, POLICY:changelog_entries_svc, POLICY:reaper_alert_history_svc, POLICY:sla_snapshots_svc, POLICY:scrape_worker_state_svc, POLICY:robots_cache_svc, POLICY:queue_sla_defaults_svc
-- Origem: 47d3241fe081/postgres

CREATE POLICY circuit_breaker_snapshots_svc ON public.circuit_breaker_snapshots TO service_role USING (true);

CREATE POLICY changelog_entries_svc ON public.changelog_entries TO service_role USING (true);

CREATE POLICY reaper_alert_history_svc ON public.reaper_alert_history TO service_role USING (true);

CREATE POLICY sla_snapshots_svc ON public.sla_snapshots TO service_role USING (true);

CREATE POLICY scrape_worker_state_svc ON public.scrape_worker_state TO service_role USING (true);

CREATE POLICY robots_cache_svc ON public.robots_cache TO service_role USING (true);

CREATE POLICY queue_sla_defaults_svc ON public.queue_sla_defaults TO service_role USING (true);

