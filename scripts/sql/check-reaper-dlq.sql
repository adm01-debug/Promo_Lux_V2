-- =============================================================================
-- Guarda de comportamento — tarefa morta pelo reaper vai para a fila de erros
-- (A-049)
-- =============================================================================
-- Roda dentro de uma transacao que termina em ROLLBACK: nada fica no banco.
-- Falha o build se `reap_stuck_queue_tasks` voltar a marcar 'dead' sem gravar
-- na fila de erros (DLQ) — era o que acontecia nas tres filas ate 2026-12-17.
-- =============================================================================
\set ON_ERROR_STOP on
BEGIN;

DO $$
DECLARE
  v_org  UUID;
  v_user UUID;
  v_job  UUID := gen_random_uuid();
  v_sq   UUID := gen_random_uuid();
  v_ws   UUID := gen_random_uuid();
  v_ig   UUID := gen_random_uuid();
  v_sq_viva UUID := gen_random_uuid();
  v_run  public.qa_reaper_runs;
  v_n    INT;
  v_txt  TEXT;
BEGIN
  SELECT o.id INTO v_org FROM public.organizations o ORDER BY o.created_at LIMIT 1;
  SELECT m.user_id INTO v_user
    FROM public.organization_members m
   WHERE m.organization_id = v_org
   ORDER BY m.created_at
   LIMIT 1;
  -- O replay das migrations roda num banco vazio: nao ha cliente para pegar.
  -- Cria a organizacao e o membro do teste (a transacao termina em ROLLBACK).
  -- Usuario em auth.users primeiro porque organization_members.user_id tem FK
  -- para auth.users (20261213130000) e o trigger handle_new_organization copia
  -- o owner_id para organization_members.
  IF v_org IS NULL OR v_user IS NULL THEN
    v_user := 'a0490000-0000-4000-8000-00000000a049';
    v_org  := 'a0490000-0000-4000-8000-0000000000aa';

    INSERT INTO auth.users (id, email, instance_id, aud, role)
    VALUES (v_user, 'qa-reaper-dlq@exemplo.com', '00000000-0000-0000-0000-000000000000',
            'authenticated', 'authenticated')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.organizations (id, name, slug, owner_id)
    VALUES (v_org, 'QA Reaper DLQ', 'qa-reaper-dlq', v_user)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.organization_members (organization_id, user_id, role)
    VALUES (v_org, v_user, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_org IS NULL OR v_user IS NULL THEN
    RAISE EXCEPTION 'FALHOU 0: o banco nao tem organizacao/membro de teste';
  END IF;

  INSERT INTO public.scrape_jobs (id, organization_id, user_id, status, name)
  VALUES (v_job, v_org, v_user, 'running', 'guarda a049');

  -- 1) gmaps (scrape_queue): no teto de tentativas -> morre
  INSERT INTO public.scrape_queue
    (id, organization_id, user_id, scrape_job_id, source, payload, status,
     attempts, max_attempts, locked_at, locked_by, sla_seconds, updated_at)
  VALUES
    (v_sq, v_org, v_user, v_job, 'gmaps', '{"q":"guarda"}'::JSONB, 'processing',
     6, 6, now() - INTERVAL '3 hours', 'guarda', 900, now() - INTERVAL '3 hours');

  -- 1b) gmaps abaixo do teto -> so volta para a fila, SEM linha na DLQ
  INSERT INTO public.scrape_queue
    (id, organization_id, user_id, source, payload, status,
     attempts, max_attempts, locked_at, locked_by, sla_seconds, updated_at)
  VALUES
    (v_sq_viva, v_org, v_user, 'gmaps', '{"q":"viva"}'::JSONB, 'processing',
     1, 6, now() - INTERVAL '3 hours', 'guarda', 900, now() - INTERVAL '3 hours');

  -- 2) sites (web_scrape_queue)
  INSERT INTO public.web_scrape_queue
    (id, organization_id, user_id, url, config_hash, status,
     attempts, max_attempts, locked_at, locked_by, sla_seconds, updated_at)
  VALUES
    (v_ws, v_org, v_user, 'https://exemplo.com.br/guarda-a049', 'hash-guarda',
     'processing', 5, 5, now() - INTERVAL '3 hours', 'guarda', 900,
     now() - INTERVAL '3 hours');

  -- 3) Instagram (o INSERT existia e nunca rodava)
  INSERT INTO public.instagram_scrape_queue
    (id, organization_id, target_type, target_value, params, config_hash, status,
     attempt, max_attempts, locked_at, locked_by, sla_seconds, updated_at)
  VALUES
    (v_ig, v_org, 'profile', '@guarda_a049', '{}'::JSONB, 'hash-ig-guarda',
     'running', 3, 3, now() - INTERVAL '3 hours', 'guarda', 900,
     now() - INTERVAL '3 hours');

  SELECT * INTO v_run FROM public.reap_stuck_queue_tasks(900);

  IF v_run.scrape_dead < 1 OR v_run.web_dead < 1 OR v_run.instagram_dead < 1 THEN
    RAISE EXCEPTION 'FALHOU 1: reaper nao matou as tres tarefas travadas (gmaps=%, web=%, insta=%)',
      v_run.scrape_dead, v_run.web_dead, v_run.instagram_dead;
  END IF;

  SELECT count(*) INTO v_n FROM public.scrape_dead_letter d WHERE d.queue_id = v_sq;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 2: tarefa gmaps morta pelo reaper nao entrou na fila de erros (linhas=%)', v_n;
  END IF;

  SELECT count(*) INTO v_n FROM public.web_scrape_dead_letter d WHERE d.original_task_id = v_ws;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 3: tarefa de site morta pelo reaper nao entrou na fila de erros (linhas=%)', v_n;
  END IF;

  SELECT count(*) INTO v_n FROM public.instagram_scrape_dead_letter d WHERE d.queue_id = v_ig;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 4: tarefa do Instagram morta pelo reaper nao entrou na fila de erros (linhas=%)', v_n;
  END IF;

  -- a linha da DLQ precisa carregar o que o reprocessamento usa
  SELECT d.source INTO v_txt FROM public.scrape_dead_letter d WHERE d.queue_id = v_sq;
  IF v_txt IS DISTINCT FROM 'gmaps' THEN
    RAISE EXCEPTION 'FALHOU 5: fila de erros do gmaps sem a origem da tarefa (source=%)', coalesce(v_txt, 'NULL');
  END IF;

  SELECT d.payload->>'formats' INTO v_txt FROM public.web_scrape_dead_letter d WHERE d.original_task_id = v_ws;
  IF v_txt IS NULL THEN
    RAISE EXCEPTION 'FALHOU 6: fila de erros de site sem o payload para reprocessar';
  END IF;

  -- o job de raspagem precisa sair de 'running'
  SELECT j.status INTO v_txt FROM public.scrape_jobs j WHERE j.id = v_job;
  IF v_txt IS DISTINCT FROM 'failed' THEN
    RAISE EXCEPTION 'FALHOU 7: job de raspagem continua % depois do reaper', coalesce(v_txt, 'NULL');
  END IF;

  -- tarefa abaixo do teto: volta para a fila e NAO vira item morto
  SELECT q.status::TEXT INTO v_txt FROM public.scrape_queue q WHERE q.id = v_sq_viva;
  IF v_txt IS DISTINCT FROM 'queued' THEN
    RAISE EXCEPTION 'FALHOU 8: tarefa abaixo do teto deveria voltar para a fila, esta %', coalesce(v_txt, 'NULL');
  END IF;
  SELECT count(*) INTO v_n FROM public.scrape_dead_letter d WHERE d.queue_id = v_sq_viva;
  IF v_n <> 0 THEN
    RAISE EXCEPTION 'FALHOU 9: tarefa reenfileirada nao pode entrar na fila de erros (linhas=%)', v_n;
  END IF;

  -- segunda execucao nao pode duplicar
  PERFORM public.reap_stuck_queue_tasks(900);
  SELECT count(*) INTO v_n FROM public.scrape_dead_letter d WHERE d.queue_id = v_sq;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 10: segunda execucao duplicou a linha da fila de erros (linhas=%)', v_n;
  END IF;

  RAISE NOTICE 'OK: as tres filas gravam na fila de erros e o job de raspagem fecha.';
END;
$$;

ROLLBACK;
