-- ---------------------------------------------------------------------------
-- Destrave das tres filas que a funcao de reap deixou de fora
-- (etapas 058, 059 e 060 de docs/qa/04-PLANO.md)
-- ---------------------------------------------------------------------------
-- Estado medido antes desta migration (definicao vigente de
-- public.reap_stuck_queue_tasks em 20260723144010, aplicada a cada minuto
-- pelo job `reap-stuck-queue-tasks`):
--
--   1) webhook_deliveries — webhook-dispatcher/index.ts:154-159 muda a entrega
--      para 'sending' antes de entregar, e a consulta seguinte (:129-136) so
--      busca 'pending'/'retrying'. Processo morto no meio (o job de cron tem
--      timeout de 60 s e o BATCH e 25 entregas de ate 10 s cada) deixa a linha
--      em 'sending' para sempre: nenhum outro caminho a devolve. 'sending'
--      existe no CHECK desde 20260718140500 e nao tem coluna de carimbo
--      proprio — o unico carimbo disponivel e `created_at`.
--
--   2) cnpj_enrich_queue — cnpj_claim_enrich_jobs (20260723163333:118-124)
--      muda para 'processing' e incrementa attempts. O worker devolve a
--      'pending' ou fecha em todos os caminhos que conhece, mas se a invocacao
--      morrer no meio o item fica em 'processing' para sempre. Aqui existe
--      `updated_at`, escrito pelo proprio claim.
--
--   3) lusha_contacts — oracle-push-bitrix/index.ts:176-183 trava em
--      'pushing_bitrix'; o estado anterior e 'enriched' (a trava exige
--      `.eq('enrichment_status','enriched')`), e e para la que o fluxo
--      precisa voltar: e o unico estado que a trava aceita e que nao implica
--      erro nem envio concluido. `updated_at` e mantido pelo trigger
--      trg_lc_updated_at (20261124060000:74-75).
--
-- Prazos (por que nao usar os 900 s das filas de raspagem): nao existe
-- trava em banco que o processo precise segurar por mais de um minuto nessas
-- tres filas, e o prazo curto so acelera a recuperacao. Os valores ficam
-- acima do pior tempo plausivel de uma invocacao:
--
--   * webhook  : BATCH 25 x timeout 10 s = 250 s (+ margem) -> 1200 s. O
--                retry seguinte e 30 s (nextRetry, attempts 1), entao a
--                recuperacao nao gera espera nova.
--   * cnpj     : o job de cron de 1 min processa BATCH_SIZE itens com
--                chamadas HTTP externas -> 1800 s.
--   * bitrix   : uma invocacao envia a lista inteira de contatos -> 1800 s.
--
-- Reentrega de webhook e aceitavel e ja e o comportamento de qualquer retry
-- (o cliente recebe `event` + `delivery_id`); o reaper so devolve para
-- 'retrying', respeitando o teto de tentativas do dispatcher (MAX_ATTEMPTS 5
-- em webhook-delivery). Item no teto vai para 'failed' em vez de ficar preso.
--
-- A funcao e recriada (CREATE OR REPLACE) com as tres filas antigas intactas:
-- nenhuma linha do bloco original mudou, so foram acrescentados os trechos
-- novos e as colunas correspondentes em qa_reaper_runs.
-- ---------------------------------------------------------------------------

-- 1) Colunas de contagem em qa_reaper_runs (a funcao devolve a linha inteira
--    e os paineis leem as colunas por nome).
ALTER TABLE public.qa_reaper_runs
  ADD COLUMN IF NOT EXISTS webhook_requeued INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS webhook_failed   INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cnpj_requeued    INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bitrix_requeued  INT NOT NULL DEFAULT 0;

-- 1b) O alerta do reaper passa a somar as entregas de webhook na DLQ; sem a
--     coluna, o insert do reaper-alerts falharia com "column not found".
ALTER TABLE public.reaper_alert_history
  ADD COLUMN IF NOT EXISTS webhook_failed INT NOT NULL DEFAULT 0;
-- 2) Reaper com as tres filas novas.
CREATE OR REPLACE FUNCTION public.reap_stuck_queue_tasks(
  p_stale_after_seconds INT DEFAULT 900
)
RETURNS public.qa_reaper_runs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
           updated_at = clock_timestamp()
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
           (SELECT array_agg(id) FROM dead)
    INTO v_ig_requeued, v_ig_dead, v_ig_dead_ids;

  INSERT INTO public.instagram_scrape_dead_letter (
    queue_id, organization_id, target_type, target_value, params,
    attempts, last_error, error_class
  )
  SELECT q.id, q.organization_id, q.target_type, q.target_value, q.params,
         q.attempt, COALESCE(q.last_error, '[reaper] worker timeout'), 'reaper_timeout'
    FROM public.instagram_scrape_queue q
   WHERE q.id = ANY (v_ig_dead_ids)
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
           updated_at = clock_timestamp()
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
           (SELECT array_agg(id) FROM dead)
    INTO v_sq_requeued, v_sq_dead, v_sq_dead_ids;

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
           updated_at = clock_timestamp()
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
           (SELECT array_agg(id) FROM dead)
    INTO v_ws_requeued, v_ws_dead, v_ws_dead_ids;

  -- --- scrape_dead_letter (legado gmaps) ---
  INSERT INTO public.scrape_dead_letter (
    queue_id, organization_id, user_id, scrape_job_id, source, payload,
    attempts, last_error, failed_at
  )
  SELECT q.id, q.organization_id, q.user_id, q.scrape_job_id, q.source, q.payload,
         q.attempts, COALESCE(q.last_error, '[reaper] worker timeout'), now()
    FROM public.scrape_queue q
   WHERE q.id = ANY (v_sq_dead_ids)
     AND NOT EXISTS (
       SELECT 1 FROM public.scrape_dead_letter d WHERE d.queue_id = q.id
     );

  -- --- fecha o job de raspagem legado ---
  -- A tarefa da fila morre, mas o job (o que o usuario ve) ficava 'running'
  -- para sempre: sem esta baixa o dono do job nunca recebe resposta.
  UPDATE public.scrape_jobs j
     SET status = 'failed',
         error_message = COALESCE(NULLIF(j.error_message, ''), '') ||
                         CASE WHEN j.error_message IS NOT NULL AND j.error_message <> '' THEN ' | ' ELSE '' END ||
                         '[reaper] tarefa travada apos o limite de tentativas',
         completed_at = clock_timestamp(),
         updated_at = clock_timestamp()
   WHERE j.status = 'running'
     AND j.id IN (
       SELECT q.scrape_job_id FROM public.scrape_queue q
        WHERE q.id = ANY (v_sq_dead_ids) AND q.scrape_job_id IS NOT NULL
     );

  -- --- web_scrape_dead_letter (sites) ---
  INSERT INTO public.web_scrape_dead_letter (
    organization_id, user_id, original_task_id, url, payload,
    attempts, last_error, failure_reason, failed_at
  )
  SELECT q.organization_id, q.user_id, q.id, q.url,
         jsonb_build_object(
           'url', q.url, 'formats', q.formats,
           'extract_schema', q.extract_schema,
           'extract_schema_hash', q.extract_schema_hash,
           'wait_for_ms', q.wait_for_ms, 'max_bytes', q.max_bytes,
           'config_hash', q.config_hash, 'trace_id', q.trace_id),
         q.attempts, COALESCE(q.last_error, '[reaper] worker timeout'),
         'reaper_timeout', now()
    FROM public.web_scrape_queue q
   WHERE q.id = ANY (v_ws_dead_ids)
     AND NOT EXISTS (
       SELECT 1 FROM public.web_scrape_dead_letter d WHERE d.original_task_id = q.id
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
$$;

REVOKE ALL ON FUNCTION public.reap_stuck_queue_tasks(INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reap_stuck_queue_tasks(INT) TO service_role;

-- 3) Indice de apoio: o reaper varre as tres filas por estado a cada minuto.
CREATE INDEX IF NOT EXISTS idx_wh_deliv_sending_stuck
  ON public.webhook_deliveries (created_at)
  WHERE status = 'sending';

CREATE INDEX IF NOT EXISTS idx_cnpj_queue_processing
  ON public.cnpj_enrich_queue (updated_at)
  WHERE status = 'processing';

CREATE INDEX IF NOT EXISTS idx_lc_pushing_bitrix
  ON public.lusha_contacts (updated_at)
  WHERE enrichment_status = 'pushing_bitrix';