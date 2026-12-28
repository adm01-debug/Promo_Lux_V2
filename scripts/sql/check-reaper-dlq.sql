-- =============================================================================
-- Guarda de comportamento — tarefa morta pelo reaper vai para a fila de erros
-- (A-049)
-- =============================================================================
-- Roda dentro de uma transacao que termina em ROLLBACK: nada fica no banco.
-- Falha o build se `reap_stuck_queue_tasks` voltar a marcar 'dead' sem gravar
-- na fila de erros (DLQ) — era o que acontecia nas tres filas ate 2026-12-17.
-- Cobre tambem as tres filas sem DLQ que o mesmo reaper destrava (E162):
-- entrega de webhook, consulta de CNPJ e envio de contato ao funil.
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
  v_hook UUID := gen_random_uuid();
  v_wh   UUID := gen_random_uuid();
  v_wh_teto  UUID := gen_random_uuid();
  v_wh_nova  UUID := gen_random_uuid();
  v_cnpj UUID := gen_random_uuid();
  v_cont UUID := gen_random_uuid();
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

  -- 4) entregas de webhook presas em 'sending': abaixo do teto, no teto e
  -- uma recente, que o reaper nao pode tocar
  INSERT INTO public.webhooks (id, organization_id, user_id, name, url)
  VALUES (v_hook, v_org, v_user, 'guarda', 'https://exemplo.com.br/hook');

  INSERT INTO public.webhook_deliveries
    (id, organization_id, user_id, webhook_id, event, payload, status, attempts, created_at)
  VALUES
    (v_wh, v_org, v_user, v_hook, 'guarda', '{}'::JSONB, 'sending', 1, now() - INTERVAL '3 hours'),
    (v_wh_teto, v_org, v_user, v_hook, 'guarda', '{}'::JSONB, 'sending', 5, now() - INTERVAL '3 hours'),
    (v_wh_nova, v_org, v_user, v_hook, 'guarda', '{}'::JSONB, 'sending', 1, now());

  -- 5) consulta de CNPJ presa
  INSERT INTO public.cnpj_enrich_queue (id, cnpj, status, updated_at)
  VALUES (v_cnpj, '11222333000181', 'processing', now() - INTERVAL '3 hours');

  -- 6) contato preso no envio ao funil
  INSERT INTO public.lusha_contacts
    (id, organization_id, user_id, lusha_company_name, full_name, email,
     enrichment_status, updated_at)
  VALUES
    (v_cont, v_org, v_user, 'Guarda', 'Contato Guarda', 'guarda@exemplo.com',
     'pushing_crm', now() - INTERVAL '3 hours');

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

  SELECT d.status INTO v_txt FROM public.webhook_deliveries d WHERE d.id = v_wh;
  IF v_txt IS DISTINCT FROM 'retrying' THEN
    RAISE EXCEPTION 'FALHOU 11: entrega de webhook presa deveria voltar a retrying, esta %', coalesce(v_txt, 'NULL');
  END IF;
  SELECT d.status INTO v_txt FROM public.webhook_deliveries d WHERE d.id = v_wh_teto;
  IF v_txt IS DISTINCT FROM 'failed' THEN
    RAISE EXCEPTION 'FALHOU 12: entrega de webhook no teto deveria ir para failed, esta %', coalesce(v_txt, 'NULL');
  END IF;
  SELECT d.status INTO v_txt FROM public.webhook_deliveries d WHERE d.id = v_wh_nova;
  IF v_txt IS DISTINCT FROM 'sending' THEN
    RAISE EXCEPTION 'FALHOU 13: entrega recente nao pode ser destravada, esta %', coalesce(v_txt, 'NULL');
  END IF;

  SELECT q.status INTO v_txt FROM public.cnpj_enrich_queue q WHERE q.id = v_cnpj;
  IF v_txt IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'FALHOU 14: consulta de CNPJ presa deveria voltar a pending, esta %', coalesce(v_txt, 'NULL');
  END IF;

  SELECT c.enrichment_status INTO v_txt FROM public.lusha_contacts c WHERE c.id = v_cont;
  IF v_txt IS DISTINCT FROM 'enriched' THEN
    RAISE EXCEPTION 'FALHOU 15: contato preso no envio ao funil deveria voltar a enriched, esta %', coalesce(v_txt, 'NULL');
  END IF;

  -- segunda execucao nao pode duplicar
  PERFORM public.reap_stuck_queue_tasks(900);
  SELECT count(*) INTO v_n FROM public.scrape_dead_letter d WHERE d.queue_id = v_sq;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 10: segunda execucao duplicou a linha da fila de erros (linhas=%)', v_n;
  END IF;

  RAISE NOTICE 'OK: as tres filas gravam na fila de erros, o job de raspagem fecha e webhook, CNPJ e contato destravam.';
END;
$$;

ROLLBACK;
