-- Politicas de leitura de admin que existiam so no banco de producao.
--
-- Medido em 2026-12-12: dos 884 objetos de `public` em producao, 135 tabelas, 11
-- views, 276 funcoes e 117 gatilhos aparecem todos em migrations; das 345 policies,
-- 9 nao apareciam em nenhuma -- exatamente estas, todas SELECT de admin
-- (`has_role(auth.uid(),'admin')`) criadas direto no banco.
--
-- Efeito do gap: um replay limpo (CI, staging, ambiente novo) sobe com
-- `authenticated` tendo GRANT SELECT nas 9 tabelas e RLS ligado, mas SEM policy
-- de SELECT -- ou seja, nenhum usuario, nem admin da plataforma, le essas tabelas.
-- Producao funciona, o historico nao reproduz.
--
-- As 9 policies sao identicas em producao: permissivas, FOR SELECT, TO authenticated,
-- USING has_role(auth.uid(),'admin') -- conferido em pg_policy (cmd 'r', polroles
-- = authenticated, unica expressao de qual). Aplicadas aqui sem alterar producao:
-- o DROP + CREATE deixa o estado igual ao do banco real.
-- =============================================================================

ALTER TABLE public.circuit_breaker_snapshots ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "circuit_breaker_snapshots_admin_select" ON public.circuit_breaker_snapshots;
CREATE POLICY "circuit_breaker_snapshots_admin_select" ON public.circuit_breaker_snapshots
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.qa_reaper_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "qa_reaper_runs_admin_select" ON public.qa_reaper_runs;
CREATE POLICY "qa_reaper_runs_admin_select" ON public.qa_reaper_runs
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.qa_test_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "qa_test_runs_admin_select" ON public.qa_test_runs;
CREATE POLICY "qa_test_runs_admin_select" ON public.qa_test_runs
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.reaper_alert_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "reaper_alert_history_admin_select" ON public.reaper_alert_history;
CREATE POLICY "reaper_alert_history_admin_select" ON public.reaper_alert_history
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.robots_cache ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "robots_cache_admin_select" ON public.robots_cache;
CREATE POLICY "robots_cache_admin_select" ON public.robots_cache
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.scrape_worker_state ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "scrape_worker_state_admin_select" ON public.scrape_worker_state;
CREATE POLICY "scrape_worker_state_admin_select" ON public.scrape_worker_state
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.sla_snapshots ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "sla_snapshots_admin_select" ON public.sla_snapshots;
CREATE POLICY "sla_snapshots_admin_select" ON public.sla_snapshots
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.vault_cookie_alert_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "vault_cookie_alert_history_admin_select" ON public.vault_cookie_alert_history;
CREATE POLICY "vault_cookie_alert_history_admin_select" ON public.vault_cookie_alert_history
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.vault_cookie_snapshots ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "vault_cookie_snapshots_admin_select" ON public.vault_cookie_snapshots;
CREATE POLICY "vault_cookie_snapshots_admin_select" ON public.vault_cookie_snapshots
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
