-- N-R (mapa 08-reverificacao-2026-12-05): tabelas de operacao legiveis por
-- qualquer um, inclusive visitante sem login.
--
-- Medido em producao: 10 tabelas internas tinham SELECT para `anon` e para
-- `authenticated` com policy `USING (true)`. Nenhuma tem `organization_id`:
-- sao de infraestrutura, nao de cliente, e por isso nunca passaram pelo
-- controle por organizacao. O conteudo nao e dado pessoal, mas e mapa de
-- operacao: `scrape_worker_state` mostra os nomes dos workers e quando pararam,
-- `robots_cache` mostra todos os hosts que o sistema raspa, `vault_cookie_*`
-- mostra os servicos com credencial vencendo, `sla_snapshots` mostra os
-- percentis da fila. Um visitante sem login lia tudo isso.
--
-- A tela que consome (src/pages/Monitoring.tsx) ja esta atras de
-- ProtectedRoute + AdminRoute, entao restringir ao admin nao tira nada de
-- ninguem que deva ver.
--
-- Fora da lista:
--   * `changelog_entries` - conteudo de produto, aberto de proposito.
--   * `queue_sla_defaults` - tem CRUD de admin legitimo (insere/edita o SLA
--     da fila pela tela); recebe policy de admin em vez de somente-leitura.
--
-- Escrita: nenhuma dessas tabelas e escrita pelo front - os snapshots e
-- historicos sao gravados por cron e por edge com service_role, e as policies
-- de escrita existentes sao todas TO service_role. Por isso `authenticated`
-- perde INSERT/UPDATE/DELETE, que so era concedido sem policy de uso.

DO $$
DECLARE
  t text;
  somente_leitura text[] := ARRAY[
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
BEGIN
  -- ---------- leitura apenas para admin ----------
  FOREACH t IN ARRAY somente_leitura LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT SELECT ON TABLE public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role', t);

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
                   t || '_so_admin_le', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated '
      'USING (public.has_role(auth.uid(), %L::text::public.app_role))',
      t || '_so_admin_le', t, 'admin');
  END LOOP;

  -- ---------- queue_sla_defaults: admin le e escreve ----------
  EXECUTE 'REVOKE ALL ON TABLE public.queue_sla_defaults FROM PUBLIC, anon, authenticated';
  EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.queue_sla_defaults TO authenticated';
  EXECUTE 'GRANT ALL ON TABLE public.queue_sla_defaults TO service_role';

  EXECUTE 'DROP POLICY IF EXISTS queue_sla_defaults_select ON public.queue_sla_defaults';
  EXECUTE 'DROP POLICY IF EXISTS queue_sla_defaults_admin_delete ON public.queue_sla_defaults';
  EXECUTE 'DROP POLICY IF EXISTS queue_sla_defaults_admin_insert ON public.queue_sla_defaults';
  EXECUTE 'DROP POLICY IF EXISTS queue_sla_defaults_admin_update ON public.queue_sla_defaults';

  EXECUTE 'CREATE POLICY queue_sla_defaults_so_admin_le ON public.queue_sla_defaults '
          'FOR SELECT TO authenticated '
          'USING (public.has_role(auth.uid(), ''admin''::public.app_role))';
  EXECUTE 'CREATE POLICY queue_sla_defaults_so_admin_grava ON public.queue_sla_defaults '
          'FOR INSERT TO authenticated '
          'WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))';
  EXECUTE 'CREATE POLICY queue_sla_defaults_so_admin_edita ON public.queue_sla_defaults '
          'FOR UPDATE TO authenticated '
          'USING (public.has_role(auth.uid(), ''admin''::public.app_role)) '
          'WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))';
  EXECUTE 'CREATE POLICY queue_sla_defaults_so_admin_apaga ON public.queue_sla_defaults '
          'FOR DELETE TO authenticated '
          'USING (public.has_role(auth.uid(), ''admin''::public.app_role))';
END $$;
