-- 11 tabelas de telemetria/observabilidade tinham policy de SELECT
-- `USING (true)` para o papel `authenticated`: qualquer usuario logado, de
-- qualquer organizacao, lia tudo. Sao tabelas globais (nao tem
-- organization_id nem user_id), entao nao ha como escopar por organizacao --
-- o certo e restringir a admin.
--
-- Por que isso importa de verdade:
--   * vault_cookie_snapshots guarda error_message vindo do servico externo de
--     cofre de cookies. O codigo gravava o corpo HTTP cru (ver
--     vault-cookie-health/index.ts), ou seja, qualquer resposta de erro do
--     cofre apareceria legivel para todo mundo.
--     volume hoje: 441 snapshots + 246 alertas.
--   * circuit_breaker_snapshots (31.960 linhas) e qa_reaper_runs (43.920)
--     expoem a topologia e a saude interna dos servicos.
--
-- Nenhuma tela le essas tabelas por SELECT direto como usuario comum; os
-- paineis (VaultCookiesPanel, useReaperHistory, SlaTrendChart, etc.) sao
-- telas de monitoramento administrativo. A ingestao continua pelo
-- service_role.
--
-- changelog_entries e queue_sla_defaults ficam de fora: sao conteudo de
-- produto que qualquer usuario deve poder ler.
--
-- O loop interno usa to_regclass para resolver o nome da policy sem DO
-- aninhado: procura cada policy de SELECT em `true` para authenticated e
-- troca por uma restrita a admin.

-- Correcao de 2026-12-07: o mesmo assunto voltou em outra migration de
-- 2026-12-07 18:00 (`20261207180000_gatilhos_duplicados_e_telemetria_restrita`),
-- que foi removida. Ela:
--   * repetia os 3 CREATE POLICY de admin deste bloco -> SQLSTATE 42710 no
--     replay, porque a policy ja existia;
--   * apagava `trg_workflow_runs_notify`, o UNICO gatilho de workflow_runs
--     daquela funcao, que e o aviso de workflow concluido;
--   * apagava `trg_companies_validate_ipc`, mas em producao o gatilho de
--     `validate_company_rating` se chama `validate_company_rating_trg` — o DROP
--     nao pegava nada.
-- Ou seja: nenhum efeito util a mais e duas regressoes. O escopo util (os
-- gatilhos duplicados e estas 9 policies) esta coberto por esta migration e
-- pela 20261205152000.

DO $$
DECLARE
  alvos text[] := ARRAY[
    'circuit_breaker_snapshots',
    'qa_reaper_runs',
    'qa_test_runs',
    'reaper_alert_history',
    'robots_cache',
    'scrape_worker_state',
    'sla_snapshots',
    'vault_cookie_alert_history',
    'vault_cookie_snapshots'
  ];
  t text;
  p record;
BEGIN
  FOREACH t IN ARRAY alvos LOOP
    FOR p IN
      SELECT pol.polname
      FROM pg_policy pol
      JOIN pg_class c ON c.oid = pol.polrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relname = t
        AND pol.polcmd = 'r'
        AND pg_get_expr(pol.polqual, pol.polrelid) = 'true'
        AND EXISTS (
          SELECT 1 FROM pg_roles r
          WHERE r.oid = ANY(pol.polroles) AND r.rolname = 'authenticated'
        )
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.polname, t);
    END LOOP;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_policy pol
      JOIN pg_class c ON c.oid = pol.polrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relname = t
        AND pol.polname = t || '_admin_select'
        AND pol.polcmd = 'r'
    ) THEN
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role))',
        t || '_admin_select', t
      );
    END IF;
  END LOOP;
END
$$;

-- A policy de admin acima e a original (`<tabela>_so_admin_le`) fazem a mesma
-- coisa. Manter as duas nao muda o resultado, mas confunde a leitura e faz o
-- replay falhar quando a primeira ja existe no ambiente. Unifica na de nome
-- `<tabela>_admin_select`.
DO $$
DECLARE
  alvos text[] := ARRAY[
    'circuit_breaker_snapshots', 'qa_reaper_runs', 'qa_test_runs',
    'reaper_alert_history', 'robots_cache', 'scrape_worker_state',
    'sla_snapshots', 'vault_cookie_alert_history', 'vault_cookie_snapshots'
  ];
  t text;
  p record;
BEGIN
  FOREACH t IN ARRAY alvos LOOP
    FOR p IN
      SELECT pol.polname
      FROM pg_policy pol
      JOIN pg_class c ON c.oid = pol.polrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relname = t
        AND pol.polcmd = 'r'
        AND pol.polname <> t || '_admin_select'
        AND EXISTS (
          SELECT 1 FROM pg_roles r
          WHERE r.oid = ANY(pol.polroles) AND r.rolname = 'authenticated'
        )
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.polname, t);
    END LOOP;
  END LOOP;
END
$$;
