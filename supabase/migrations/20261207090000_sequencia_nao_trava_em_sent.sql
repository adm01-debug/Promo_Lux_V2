-- Item 35b: destinatario travava em `sent` e o follow-up nunca saia
--
-- MEDIDO EM PRODUCAO: `advance_recipient_step` so atualiza `current_step`,
-- `next_action_at`, `sequence_completed_at` e `last_step_error`. Quem muda
-- `status` e `record_campaign_event`, que marca `sent` no primeiro envio.
-- O dispatcher, porem, so seleciona (`campaign-dispatch/index.ts:278`)
-- `.in("status", ["pending","queued"])`. Resultado: depois da etapa 1 o
-- destinatario fica `sent` para sempre e nenhuma funcao o devolve a fila --
-- sequencia com mais de uma etapa de e-mail nunca envia a etapa 2.
--
-- A correcao devolve o status para `queued` quando ainda ha etapa futura e o
-- status atual permite reagendamento. Nao mexe em quem saiu da fila:
-- `unsubscribed`, `bounced` e `replied` continuam terminais, e `sequence_completed_at`
-- ja e o sinal de fim de sequencia usado pelo proprio seletor.
CREATE OR REPLACE FUNCTION public.advance_recipient_step(
  _recipient_id uuid,
  _next_step integer,
  _next_action_at timestamp with time zone,
  _completed boolean,
  _error text DEFAULT NULL::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.campaign_recipients
     SET current_step = _next_step,
         next_action_at = _next_action_at,
         sequence_completed_at = CASE WHEN _completed THEN now() ELSE sequence_completed_at END,
         last_step_error = _error,
         status = CASE
           WHEN _completed THEN status
           WHEN status IN ('pending', 'queued', 'sent', 'failed') THEN 'queued'
           ELSE status
         END,
         updated_at = now()
   WHERE id = _recipient_id;
END;
$function$;

COMMENT ON FUNCTION public.advance_recipient_step(uuid, integer, timestamp with time zone, boolean, text) IS
  'Avanca a etapa da sequencia. Devolve o status para queued quando ainda ha etapa futura (item 35b: antes ficava sent e o follow-up nunca saia).';

REVOKE ALL ON FUNCTION public.advance_recipient_step(uuid, integer, timestamp with time zone, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.advance_recipient_step(uuid, integer, timestamp with time zone, boolean, text) TO authenticated, service_role;