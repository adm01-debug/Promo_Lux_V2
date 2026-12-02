-- Etapas 061 e 062 do plano de QA (achados G17-1 e G17-3).
--
-- 061: o motor de campanha enviava o e-mail ANTES de gravar em campaign_messages.
--      O indice unico (recipient_id, step_index) impedia o registro duplicado,
--      nao o envio. Com o cron a cada 10 min e execucoes sobrepostas, o mesmo
--      destinatario podia receber o mesmo e-mail duas vezes.
--      Agora o registro e RESERVADO antes do envio, com delivery_status
--      'sending'. Se o indice unico recusar a insercao, outra execucao ja
--      pegou aquele destinatario e o loop pula.
--
-- 062: com a reserva, uma queda no meio do envio deixa a linha presa em
--      'sending'. Para e-mail, destravar significa POSSIVELMENTE REENVIAR, o
--      que e pior do que ficar preso. Portanto o destrave NAO reenvia: manda
--      para revisao humana ('needs_review'), onde o dono decide.

-- 1) Estado de entrega da mensagem.
--
--    Sem DEFAULT de proposito: linha gravada por qualquer versao antiga do
--    motor continua NULL (= enviada, sem controle de reserva) e nunca entra no
--    destrave nem nos leitores novos.
ALTER TABLE public.campaign_messages
  ADD COLUMN IF NOT EXISTS delivery_status TEXT,
  ADD COLUMN IF NOT EXISTS sending_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS send_error TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'campaign_messages_delivery_status_check'
      AND conrelid = 'public.campaign_messages'::regclass
  ) THEN
    ALTER TABLE public.campaign_messages
      ADD CONSTRAINT campaign_messages_delivery_status_check
      CHECK (
        delivery_status IS NULL
        OR delivery_status IN ('sending', 'sent', 'failed', 'needs_review')
      );
  END IF;
END $$;

COMMENT ON COLUMN public.campaign_messages.delivery_status IS
  'sending = reservada por uma execucao e ainda sem resposta do provedor; sent = confirmada; failed = provedor recusou; needs_review = presa em sending e mandada para revisao humana (ver etapa 062). NULL = anterior ao controle de reserva.';

-- 2) Destrave: NAO reenvia. Apenas marca para revisao humana.
--
--    Prazo maior que o tempo-limite de envio do provedor para nao colher uma
--    reserva que ainda esta em andamento.
CREATE OR REPLACE FUNCTION public.reap_stuck_campaign_messages(
  p_stale_after_seconds INT DEFAULT 3600
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INT := 0;
BEGIN
  WITH stuck AS (
    SELECT m.id
      FROM public.campaign_messages m
     WHERE m.delivery_status = 'sending'
       AND COALESCE(m.sending_started_at, m.created_at)
           < now() - make_interval(secs => p_stale_after_seconds)
     FOR UPDATE SKIP LOCKED
  )
  UPDATE public.campaign_messages m
     SET delivery_status = 'needs_review',
         send_error = COALESCE(m.send_error || ' | ', '') ||
           '[reaper] envio preso em sending por mais de ' ||
           p_stale_after_seconds || 's — enviado para revisao humana, NAO reenviado automaticamente'
   WHERE m.id IN (SELECT id FROM stuck);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

COMMENT ON FUNCTION public.reap_stuck_campaign_messages(INT) IS
  'Marca mensagens de campanha presas em delivery_status=sending como needs_review. Nunca reenvia nada: reenviar e-mail por engano e pior do que deixar preso (etapa 062).';

REVOKE ALL ON FUNCTION public.reap_stuck_campaign_messages(INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reap_stuck_campaign_messages(INT) TO service_role;

-- 3) Indices para o destrave e para a tela de revisao.
CREATE INDEX IF NOT EXISTS idx_campaign_messages_sending_stuck
  ON public.campaign_messages (COALESCE(sending_started_at, created_at))
  WHERE delivery_status = 'sending';

CREATE INDEX IF NOT EXISTS idx_campaign_messages_needs_review
  ON public.campaign_messages (campaign_id, created_at DESC)
  WHERE delivery_status = 'needs_review';

-- 4) Agendamento do destrave: a cada 5 minutos, prazo de 1 hora.
--    Sem cron a funcao nao roda sozinha e a etapa 062 fica inerte.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'reap-stuck-campaign-messages';
    PERFORM cron.schedule(
      'reap-stuck-campaign-messages',
      '*/5 * * * *',
      $cron$ SELECT public.reap_stuck_campaign_messages(3600); $cron$
    );
  END IF;
END $$;