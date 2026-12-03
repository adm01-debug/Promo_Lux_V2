CREATE OR REPLACE FUNCTION public.reap_stuck_queue_tasks(p_stale_after_seconds integer DEFAULT 900)
 RETURNS qa_reaper_runs
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_started TIMESTAMPTZ := clock_timestamp();
  v_ig_requeued INT := 0;
  v_ig_dead INT := 0;
  v_sq_requeued INT := 0;
  v_sq_dead INT := 0;
  v_ws_requeued INT := 0;
  v_ws_dead INT := 0;
  v_wh_requeued INT := 0;
  v_wh_failed INT := 0;
  v_cnpj_requeued INT := 0;
  v_bitrix_requeued INT := 0;
  v_row public.qa_reaper_runs;
BEGIN
  -- Um item e "travado" se locked_at < now() - stale_threshold(row),
  -- onde stale_threshold = clamp(coalesce(sla*3, p_stale_after_seconds), 120s, 4h).
  -- Isso evita reaper prematuro de tarefas longas (fonte dos warnings de runtime)
  -- sem deixar tarefas curtas presas por 15 min.

  -- --- Instagram ---
  WITH stuck AS (
    SELECT id, attempt, max_attempts, sla_seconds
      FROM public.instagram_scrape_queue
     WHERE status = 'running'
       AND locked_at IS NOT NULL
       AND locked_at < now() - make_interval(
             secs => LEAST(14400, GREATEST(120,
                       COALESCE(sla_seconds * 3, p_stale_after_seconds)))
           )
     FOR UPDATE SKIP LOCKED
  ),
  dead AS (
    UPDATE public.instagram_scrape_queue q
       SET status = 'dead',
           locked_at = NULL, locked_by = NULL,
           last_error = COALESCE(NULLIF(q.last_error, ''), '') ||
                        CASE WHEN q.last_error IS NOT NULL AND q.last_error <> '' THEN ' | ' ELSE '' END ||
                        '[reaper] worker timeout — exceeded max_attempts',
           updated_at = now()
      FROM stuck s
     WHERE q.id = s.id AND s.attempt >= s.max_attempts
     RETURNING q.id
  ),
  requeue AS (
    UPDATE public.instagram_scrape_queue q
       SET status = 'queued',
           locked_at = NULL, locked_by = NULL,
           next_run_at = now() + public.compute_sla_backoff(s.sla_seconds, s.attempt + 1),
           last_error = COALESCE(NULLIF(q.last_error, ''), '') ||
                        CASE WHEN q.last_error IS NOT NULL AND q.last_error <> '' THEN ' | ' ELSE '' END ||
                        '[reaper] requeued (SLA-aware backoff)',
           updated_at = now()
      FROM stuck s
     WHERE q.id = s.id AND s.attempt < s.max_attempts
     RETURNING q.id
  )
  SELECT (SELECT count(*) FROM requeue), (SELECT count(*) FROM dead)
    INTO v_ig_requeued, v_ig_dead;

  INSERT INTO public.instagram_scrape_dead_letter (
    queue_id, organization_id, target_type, target_value, params,
    attempts, last_error, error_class
  )
  SELECT q.id, q.organization_id, q.target_type, q.target_value, q.params,
         q.attempt, COALESCE(q.last_error, '[reaper] worker timeout'), 'reaper_timeout'
    FROM public.instagram_scrape_queue q
   WHERE q.status = 'dead'
     AND q.updated_at >= v_started
     AND NOT EXISTS (
       SELECT 1 FROM public.instagram_scrape_dead_letter d WHERE d.queue_id = q.id
     );

  -- --- scrape_queue (legado) ---
  WITH stuck AS (
    SELECT id, attempts, max_attempts, sla_seconds
      FROM public.scrape_queue
     WHERE status = 'processing'
       AND locked_at IS NOT NULL
       AND locked_at < now() - make_interval(
             secs => LEAST(14400, GREATEST(120,
                       COALESCE(sla_seconds * 3, p_stale_after_seconds)))
           )
     FOR UPDATE SKIP LOCKED
  ),
  dead AS (
    UPDATE public.scrape_queue q
       SET status = 'dead',
           locked_at = NULL, locked_by = NULL,
           last_error = COALESCE(NULLIF(q.last_error, ''), '') ||
                        CASE WHEN q.last_error IS NOT NULL AND q.last_error <> '' THEN ' | ' ELSE '' END ||
                        '[reaper] worker timeout — exceeded max_attempts',
           updated_at = now()
      FROM stuck s
     WHERE q.id = s.id AND s.attempts >= s.max_attempts
     RETURNING q.id
  ),
  requeue AS (
    UPDATE public.scrape_queue q
       SET status = 'queued',
           locked_at = NULL, locked_by = NULL,
           next_run_at = now() + public.compute_sla_backoff(s.sla_seconds, s.attempts + 1),
           last_error = COALESCE(NULLIF(q.last_error, ''), '') ||
                        CASE WHEN q.last_error IS NOT NULL AND q.last_error <> '' THEN ' | ' ELSE '' END ||
                        '[reaper] requeued (SLA-aware backoff)',
           updated_at = now()
      FROM stuck s
     WHERE q.id = s.id AND s.attempts < s.max_attempts
     RETURNING q.id
  )
  SELECT (SELECT count(*) FROM requeue), (SELECT count(*) FROM dead)
    INTO v_sq_requeued, v_sq_dead;

  -- --- web_scrape_queue ---
  WITH stuck AS (
    SELECT id, attempts, max_attempts, sla_seconds
      FROM public.web_scrape_queue
     WHERE status = 'processing'
       AND locked_at IS NOT NULL
       AND locked_at < now() - make_interval(
             secs => LEAST(14400, GREATEST(120,
                       COALESCE(sla_seconds * 3, p_stale_after_seconds)))
           )
     FOR UPDATE SKIP LOCKED
  ),
  dead AS (
    UPDATE public.web_scrape_queue q
       SET status = 'dead',
           locked_at = NULL, locked_by = NULL,
           last_error = COALESCE(NULLIF(q.last_error, ''), '') ||
                        CASE WHEN q.last_error IS NOT NULL AND q.last_error <> '' THEN ' | ' ELSE '' END ||
                        '[reaper] worker timeout — exceeded max_attempts',
           updated_at = now()
      FROM stuck s
     WHERE q.id = s.id AND s.attempts >= s.max_attempts
     RETURNING q.id
  ),
  requeue AS (
    UPDATE public.web_scrape_queue q
       SET status = 'queued',
           locked_at = NULL, locked_by = NULL,
           next_run_at = now() + public.compute_sla_backoff(s.sla_seconds, s.attempts + 1),
           last_error = COALESCE(NULLIF(q.last_error, ''), '') ||
                        CASE WHEN q.last_error IS NOT NULL AND q.last_error <> '' THEN ' | ' ELSE '' END ||
                        '[reaper] requeued (SLA-aware backoff)',
           updated_at = now()
      FROM stuck s
     WHERE q.id = s.id AND s.attempts < s.max_attempts
     RETURNING q.id
  )
  SELECT (SELECT count(*) FROM requeue), (SELECT count(*) FROM dead)
    INTO v_ws_requeued, v_ws_dead;

  -- --- webhook_deliveries (etapa 058) ---
  -- 'sending' nao tem carimbo proprio: created_at e a hora em que a entrega
  -- entrou na fila, sempre anterior ao claim. attempts >= 5 ja e o teto do
  -- dispatcher (MAX_ATTEMPTS) — devolver ao 'retrying' deixaria a linha num
  -- estado que a consulta dele nunca pega, entao o destino correto e 'failed'.
  WITH stuck AS (
    SELECT id, attempts
      FROM public.webhook_deliveries
     WHERE status = 'sending'
       AND created_at < now() - interval '1200 seconds'
     FOR UPDATE SKIP LOCKED
  ),
  failed AS (
    UPDATE public.webhook_deliveries d
       SET status = 'failed',
           next_retry_at = NULL,
           error_message = COALESCE(NULLIF(d.error_message, ''), '') ||
                           CASE WHEN d.error_message IS NOT NULL AND d.error_message <> '' THEN ' | ' ELSE '' END ||
                           '[reaper] entrega presa em sending — limite de tentativas atingido'
      FROM stuck s
     WHERE d.id = s.id AND s.attempts >= 5
     RETURNING d.id
  ),
  requeue AS (
    UPDATE public.webhook_deliveries d
       SET status = 'retrying',
           next_retry_at = now(),
           error_message = COALESCE(NULLIF(d.error_message, ''), '') ||
                           CASE WHEN d.error_message IS NOT NULL AND d.error_message <> '' THEN ' | ' ELSE '' END ||
                           '[reaper] entrega presa em sending — devolvida a retrying'
      FROM stuck s
     WHERE d.id = s.id AND s.attempts < 5
     RETURNING d.id
  )
  SELECT (SELECT count(*) FROM requeue), (SELECT count(*) FROM failed)
    INTO v_wh_requeued, v_wh_failed;

  -- --- cnpj_enrich_queue (etapa 059) ---
  -- updated_at e escrito pelo claim (cnpj_claim_enrich_jobs) no instante em
  -- que o item vira 'processing'. next_retry_at imediato: a reserva de
  -- frequencia e feita de novo pelo worker no proximo ciclo.
  WITH stuck AS (
    SELECT id
      FROM public.cnpj_enrich_queue
     WHERE status = 'processing'
       AND updated_at < now() - interval '1800 seconds'
     FOR UPDATE SKIP LOCKED
  ),
  requeue AS (
    UPDATE public.cnpj_enrich_queue q
       SET status = 'pending',
           next_retry_at = now(),
           updated_at = now(),
           last_error = COALESCE(NULLIF(q.last_error, ''), '') ||
                        CASE WHEN q.last_error IS NOT NULL AND q.last_error <> '' THEN ' | ' ELSE '' END ||
                        '[reaper] item preso em processing — devolvido a pending'
      FROM stuck s
     WHERE q.id = s.id
     RETURNING q.id
  )
  SELECT count(*) INTO v_cnpj_requeued FROM requeue;

  -- --- lusha_contacts (etapa 060) ---
  -- Estado anterior e 'enriched' (ver comentario do cabecalho). bitrix_contact_id
  -- nulo faz parte da condicao da trava original, entao e mantida: contato que
  -- ja chegou ao Bitrix nao volta para a fila de envio.
  WITH stuck AS (
    SELECT id
      FROM public.lusha_contacts
     WHERE enrichment_status = 'pushing_bitrix'
       AND bitrix_contact_id IS NULL
       AND updated_at < now() - interval '1800 seconds'
     FOR UPDATE SKIP LOCKED
  ),
  requeue AS (
    UPDATE public.lusha_contacts c
       SET enrichment_status = 'enriched',
           last_error = 'envio ao Bitrix interrompido — destravado pelo reaper e devolvido a fila'
      FROM stuck s
     WHERE c.id = s.id
     RETURNING c.id
  )
  SELECT count(*) INTO v_bitrix_requeued FROM requeue;

  INSERT INTO public.qa_reaper_runs (
    stale_after_seconds,
    instagram_requeued, instagram_dead,
    scrape_requeued,    scrape_dead,
    web_requeued,       web_dead,
    webhook_requeued,   webhook_failed,
    cnpj_requeued,      bitrix_requeued,
    duration_ms
  ) VALUES (
    p_stale_after_seconds,
    v_ig_requeued, v_ig_dead,
    v_sq_requeued, v_sq_dead,
    v_ws_requeued, v_ws_dead,
    v_wh_requeued, v_wh_failed,
    v_cnpj_requeued, v_bitrix_requeued,
    EXTRACT(MILLISECOND FROM (clock_timestamp() - v_started))::INT
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$function$
