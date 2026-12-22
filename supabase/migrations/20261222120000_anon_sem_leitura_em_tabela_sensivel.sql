-- 2026-12-22 (consolidacao): a A-016 (20261217230500_visitante_...) ja revoga
-- TUDO de anon em public, inclusive os 28 revokes abaixo. Esta migration fica
-- por idempotencia (REVOKE e' no-op quando o privilegio ja nao existe) e como
-- registro do achado; o baseline scripts/sql/anon-table-select-baseline.txt
-- passou a ser vazio e as 83 entradas antigas ficaram como historico comentado.
--
-- Achado P2-1 (auditoria exaustiva de 2026-12-22): o guarda do job
-- "Database Guards" e obrigatorio da main e nunca executou de verdade. Rodado
-- pela primeira vez contra o schema completo (replay local de todas as
-- migrations), `scripts/check-anon-grants.sh` acusou 28 tabelas legiveis por
-- `anon` fora do baseline `scripts/sql/anon-table-select-baseline.txt`.
--
-- Por que isto importa: o repositorio e publico e a chave publicavel vai no
-- bundle do front, entao qualquer pessoa na internet fala com a Data API como
-- `anon`. Hoje o RLS de todas as 28 nega a leitura (conferido: nenhuma policy
-- e escrita para `anon`), mas o grant significa que basta uma policy futura
-- sem `TO` explicita para o dado vazar - o mesmo padrao que expos
-- health_checks em 2026-12-02 (20261202140000_anon_sem_health_checks_e_dlq.sql).
--
-- Nenhuma dessas tabelas e lida pelo front anonimo: a consulta publica do
-- site passa so pelas 4 RPCs de anon (get_public_status, get_public_uptime,
-- get_survey_by_token, submit_survey_response), que sao SECURITY DEFINER e
-- nao dependem deste grant. Por isso a trava e cirurgica: revogar o SELECT de
-- `anon` sem tocar em policy, `authenticated`, `service_role` nem RLS.
--
-- audit_logs sai do baseline (o grant ja nao existia no schema replayado):
-- a entrada ali so mascarava a divergencia.

REVOKE SELECT ON TABLE public.api_rate_limits             FROM anon;
REVOKE SELECT ON TABLE public.bulk_imports                FROM anon;
REVOKE SELECT ON TABLE public.campaign_meetings           FROM anon;
REVOKE SELECT ON TABLE public.campaign_warmup_state       FROM anon;
REVOKE SELECT ON TABLE public.changelog_entries           FROM anon;
REVOKE SELECT ON TABLE public.company_lifecycle_history   FROM anon;
REVOKE SELECT ON TABLE public.dashboard_layouts           FROM anon;
REVOKE SELECT ON TABLE public.data_subject_requests       FROM anon;
REVOKE SELECT ON TABLE public.deal_lost_reasons           FROM anon;
REVOKE SELECT ON TABLE public.deal_predictions            FROM anon;
REVOKE SELECT ON TABLE public.email_templates             FROM anon;
REVOKE SELECT ON TABLE public.enrichment_provider_pricing FROM anon;
REVOKE SELECT ON TABLE public.enrichment_provider_runs    FROM anon;
REVOKE SELECT ON TABLE public.ip_allowlist                FROM anon;
REVOKE SELECT ON TABLE public.lead_score_models           FROM anon;
REVOKE SELECT ON TABLE public.lead_scores                 FROM anon;
REVOKE SELECT ON TABLE public.next_best_actions           FROM anon;
REVOKE SELECT ON TABLE public.oauth_state_nonces          FROM anon;
REVOKE SELECT ON TABLE public.org_integrations            FROM anon;
REVOKE SELECT ON TABLE public.pii_redaction_rules         FROM anon;
REVOKE SELECT ON TABLE public.role_permissions            FROM anon;
REVOKE SELECT ON TABLE public.sales_goals                 FROM anon;
REVOKE SELECT ON TABLE public.satisfaction_responses      FROM anon;
REVOKE SELECT ON TABLE public.satisfaction_surveys        FROM anon;
REVOKE SELECT ON TABLE public.scheduled_report_runs       FROM anon;
REVOKE SELECT ON TABLE public.scheduled_reports           FROM anon;
REVOKE SELECT ON TABLE public.warmup_profiles             FROM anon;
REVOKE SELECT ON TABLE public.workflow_run_events         FROM anon;
