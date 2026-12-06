-- Itens N-T, N-K e N-R da reverificacao, medidos em producao em 2026-12-07.

-- ---------- N-T: o mesmo gatilho criado mais de uma vez ----------
-- increment_version rodava 2x por UPDATE (a funcao faz NEW.version = OLD + 1),
-- entao a versao pulava de 2 em 2. EditCompanyDialog:270 usa
-- `.eq("version", currentVersion)` como trava otimista: a 2a edicao de uma
-- empresa falhava com 0 linhas em silencio (o mesmo vale para deals).
-- notify_on_enrichment 2x gerava duas notificacoes iguais por empresa.
-- Os demais (prevent_user_id_change 3x, validate_ipc_score 2x,
-- update_updated_at_column 2x) eram apenas custo extra em cada UPDATE.
DROP TRIGGER IF EXISTS tr_companies_version               ON public.companies;
DROP TRIGGER IF EXISTS tr_deals_version                   ON public.deals;
DROP TRIGGER IF EXISTS trg_notify_enrichment              ON public.companies;
DROP TRIGGER IF EXISTS trg_companies_prevent_uid_change   ON public.companies;
DROP TRIGGER IF EXISTS trg_companies_validate_ipc         ON public.companies;
DROP TRIGGER IF EXISTS update_companies_updated_at        ON public.companies;
DROP TRIGGER IF EXISTS update_profiles_updated_at         ON public.profiles;
DROP TRIGGER IF EXISTS update_stakeholders_updated_at     ON public.stakeholders;
DROP TRIGGER IF EXISTS prevent_user_id_change_stakeholders ON public.stakeholders;
DROP TRIGGER IF EXISTS trg_stakeholders_prevent_uid_change ON public.stakeholders;

-- ---------- N-K: cron repetido ----------
-- 109 (de hora em hora) e 110 (a cada 10 min) chamam a MESMA funcao
-- capture_dlq_health_snapshots(). O 110 ja entrega granularidade maior;
-- o 109 so refazia o trabalho no minuto zero de cada hora.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobid = 109)
     AND EXISTS (SELECT 1 FROM cron.job WHERE jobid = 110) THEN
    PERFORM cron.unschedule(109);
  END IF;
END
$$;

-- ---------- N-R: telemetria de plataforma aberta a qualquer conta ----------
-- sla_snapshots, circuit_breaker_snapshots e qa_test_runs nao tem
-- organization_id nem user_id: o dado e da instalacao, nao do cliente. A policy
-- era USING (true) para authenticated, e /monitoring (App.tsx:225) so exige
-- login -- qualquer pessoa de qualquer organizacao lia os 32.968 snapshots de
-- circuit breaker, nomes de servico e estado de falha da plataforma.
-- Passa a exigir o papel admin, que e o mesmo criterio das demais funcoes de
-- operacao (capture_dlq_health_snapshots ja faz exatamente esta checagem).
DROP POLICY IF EXISTS "Snapshots visíveis a autenticados" ON public.circuit_breaker_snapshots;
DROP POLICY IF EXISTS qa_runs_read_authenticated         ON public.qa_test_runs;
DROP POLICY IF EXISTS sla_snapshots_auth_select          ON public.sla_snapshots;

CREATE POLICY circuit_breaker_snapshots_admin_select ON public.circuit_breaker_snapshots
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY qa_test_runs_admin_select ON public.qa_test_runs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY sla_snapshots_admin_select ON public.sla_snapshots
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
