-- E035 (A-034, A-036): transmissao ao vivo igual ao que a tela assina.
--
-- Estado anterior de producao (retrato origin/contexto, 2026-12-27): 6 tabelas em
-- supabase_realtime (automation_execution_logs, companies, lusha_dm_search_history,
-- scrape_dead_letter, scrape_jobs, scrape_queue), todas com REPLICA IDENTITY DEFAULT.
--
-- Estado final declarado, igual em producao e num banco criado pelas migrations:
--   * publicacao: exatamente as 11 tabelas que a tela assina em postgres_changes;
--   * REPLICA IDENTITY FULL: as 5 ja declaradas em 20260713122625;
--     as outras 6 ficam DEFAULT.
-- Quem recebe cada linha continua decidido pela RLS; nenhuma policy muda aqui.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['notifications','workflows','deals','automation_steps','scrape_results'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;

  -- Publicadas por migrations antigas, ausentes em producao e sem assinante na tela.
  -- Em producao este laco nao faz nada.
  FOREACH t IN ARRAY ARRAY['campaigns','intent_signals','stakeholders','workflow_runs'] LOOP
    IF EXISTS (SELECT 1 FROM pg_publication_tables
                WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime DROP TABLE public.%I', t);
    END IF;
  END LOOP;

  -- scrape_jobs precisa do status anterior para avisar so na troca de status.
  FOREACH t IN ARRAY ARRAY['companies','scrape_jobs','scrape_queue','automation_execution_logs','scrape_dead_letter'] LOOP
    EXECUTE format('ALTER TABLE public.%I REPLICA IDENTITY FULL', t);
  END LOOP;
END;
$$;
