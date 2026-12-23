-- ---------------------------------------------------------------------------
-- A-049: raspagem que trava e morre passa a ir para a fila de erros
-- ---------------------------------------------------------------------------
-- Medido em 2026-12-17 na definicao vigente de public.reap_stuck_queue_tasks
-- (20261126260000_reaper_filas_webhook_cnpj_bitrix.sql, aplicada a cada minuto
-- pelo job `reap-stuck-queue-tasks`):
--
--   1) os blocos de `scrape_queue` e `web_scrape_queue` so faziam
--      `SET status = 'dead'`. O caminho normal de falha (fail_scrape_task e
--      fail_web_scrape_task) grava na fila de erros ANTES de marcar 'dead',
--      entao o item morto pelo reaper sumia: nao aparecia no painel de DLQ
--      (`useDlqItems`) e nao podia ser reprocessado
--      (`replay_dead_letter_batch`, `replay_web_dead_letter_batch`).
--
--   2) o bloco do Instagram TINHA o INSERT, mas ele nunca rodava: procurava as
--      linhas por `q.updated_at >= v_started`, com `v_started :=
--      clock_timestamp()` e o UPDATE gravando `updated_at = now()`. Dentro de
--      uma transacao `now()` e a hora de inicio dela, sempre ANTERIOR ao
--      clock_timestamp() de dentro da funcao, entao a condicao e sempre falsa.
--      Medido no Postgres 17.6 descartavel: tarefa travada vira 'dead', o
--      contador `instagram_dead` sobe e a fila de erros continua vazia.
--
-- Correcao: cada bloco passa a guardar os ids que ELE matou
-- (`array_agg` sobre o RETURNING do CTE `dead`) e os INSERT usam
-- `id = ANY(...)`, sem depender de relogio. Nenhuma outra linha mudou: as
-- colunas gravadas sao exatamente as mesmas dos dois `fail_*_task`, as
-- contagens de `qa_reaper_runs` continuam iguais e o `NOT EXISTS` mantem a
-- execucao idempotente.
-- ---------------------------------------------------------------------------

ALTER TABLE public.qa_reaper_runs
  ADD COLUMN IF NOT EXISTS crm_requeued INT NOT NULL DEFAULT 0;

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
  v_crm_requeued INT := 0;
  -- A-049: ids mortos NESTA execucao. A versao anterior tentava achar as
  -- linhas por `updated_at >= v_started`, mas `v_started` e clock_timestamp()
  -- e o UPDATE grava now() (hora de inicio da transacao, sempre ANTERIOR),
  -- entao o filtro nunca casava e nem o INSERT do Instagram rodava.
  v_ig_dead_ids UUID[] := '{}';
  v_sq_dead_ids UUID[] := '{}';
  v_ws_dead_ids UUID[] := '{}';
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
  SELECT (SELECT count(*) FROM requeue), (SELECT count(*) FROM dead),
         (SELECT COALESCE(array_agg(id), '{}') FROM dead)
    INTO v_ig_requeued, v_ig_dead, v_ig_dead_ids;

  INSERT INTO public.instagram_scrape_dead_letter (
    queue_id, organization_id, target_type, target_value, params,
    attempts, last_error, error_class
  )
  SELECT q.id, q.organization_id, q.target_type, q.target_value, q.params,
         q.attempt, COALESCE(q.last_error, '[reaper] worker timeout'), 'reaper_timeout'
    FROM public.instagram_scrape_queue q
   WHERE q.id = ANY(v_ig_dead_ids)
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
  SELECT (SELECT count(*) FROM requeue), (SELECT count(*) FROM dead),
         (SELECT COALESCE(array_agg(id), '{}') FROM dead)
    INTO v_sq_requeued, v_sq_dead, v_sq_dead_ids;

  -- A-049: o item que o reaper mata precisa ir para a fila de erros, igual
  -- ao caminho normal (fail_scrape_task). Sem isto ele sumia do painel de
  -- DLQ e nao podia ser reprocessado. O NOT EXISTS evita linha repetida se
  -- o worker tambem tiver registrado.
  INSERT INTO public.scrape_dead_letter (
    queue_id, organization_id, user_id, scrape_job_id, source, payload,
    attempts, last_error
  )
  SELECT q.id, q.organization_id, q.user_id, q.scrape_job_id, q.source,
         q.payload, q.attempts,
         COALESCE(NULLIF(q.last_error, ''), '[reaper] worker timeout')
    FROM public.scrape_queue q
   WHERE q.id = ANY(v_sq_dead_ids)
     AND NOT EXISTS (
       SELECT 1 FROM public.scrape_dead_letter d WHERE d.queue_id = q.id
     );

  -- A-049: fail_scrape_task tambem fecha o job de raspagem; sem isto o job
  -- ficava 'running' para sempre na tela depois do reaper.
  UPDATE public.scrape_jobs j
     SET status = 'failed',
         error_message = COALESCE(NULLIF(q.last_error, ''), '[reaper] worker timeout'),
         updated_at = now()
    FROM public.scrape_queue q
   WHERE q.id = ANY(v_sq_dead_ids)
     AND q.scrape_job_id = j.id
     AND j.status <> 'failed';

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
  SELECT (SELECT count(*) FROM requeue), (SELECT count(*) FROM dead),
         (SELECT COALESCE(array_agg(id), '{}') FROM dead)
    INTO v_ws_requeued, v_ws_dead, v_ws_dead_ids;

  -- A-049: mesma coisa na fila de raspagem de sites (fail_web_scrape_task).
  INSERT INTO public.web_scrape_dead_letter (
    organization_id, user_id, original_task_id, url, payload,
    attempts, last_error, failure_reason, trace_id
  )
  SELECT q.organization_id, q.user_id, q.id, q.url,
         jsonb_build_object(
           'formats', q.formats, 'extract_schema', q.extract_schema,
           'wait_for_ms', q.wait_for_ms, 'max_bytes', q.max_bytes
         ),
         q.attempts,
         COALESCE(NULLIF(q.last_error, ''), '[reaper] worker timeout'),
         'reaper_timeout', q.trace_id
    FROM public.web_scrape_queue q
   WHERE q.id = ANY(v_ws_dead_ids)
     AND NOT EXISTS (
       SELECT 1 FROM public.web_scrape_dead_letter d
        WHERE d.original_task_id = q.id
     );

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

  -- --- lusha_contacts (etapa 060, funil proprio) ---
  -- Estado anterior e 'enriched'. crm_contact_id nulo faz parte da condicao da
  -- trava original, entao e mantida: contato que ja chegou ao funil nao volta
  -- para a fila de envio.
  WITH stuck AS (
    SELECT id
      FROM public.lusha_contacts
     WHERE enrichment_status = 'pushing_crm'
       AND crm_contact_id IS NULL
       AND updated_at < now() - interval '1800 seconds'
     FOR UPDATE SKIP LOCKED
  ),
  requeue AS (
    UPDATE public.lusha_contacts c
       SET enrichment_status = 'enriched',
           last_error = 'envio ao funil interrompido: destravado pelo reaper e devolvido a fila'
      FROM stuck s
     WHERE c.id = s.id
     RETURNING c.id
  )
  SELECT count(*) INTO v_crm_requeued FROM requeue;

  INSERT INTO public.qa_reaper_runs (
    stale_after_seconds,
    instagram_requeued, instagram_dead,
    scrape_requeued,    scrape_dead,
    web_requeued,       web_dead,
    webhook_requeued,   webhook_failed,
    cnpj_requeued,      crm_requeued,
    duration_ms
  ) VALUES (
    p_stale_after_seconds,
    v_ig_requeued, v_ig_dead,
    v_sq_requeued, v_sq_dead,
    v_ws_requeued, v_ws_dead,
    v_wh_requeued, v_wh_failed,
    v_cnpj_requeued, v_crm_requeued,
    EXTRACT(MILLISECOND FROM (clock_timestamp() - v_started))::INT
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$function$;

COMMENT ON FUNCTION public.reap_stuck_queue_tasks(INT) IS
  'A-049: alem de destravar/matar tarefa parada, grava o item morto na fila de erros (scrape_dead_letter, web_scrape_dead_letter, instagram_scrape_dead_letter) e fecha o job de raspagem, para que o painel de DLQ mostre e permita reprocessar.';
