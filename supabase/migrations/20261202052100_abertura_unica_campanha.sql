-- Etapa 163 (achado G17-6): `campaigns.opened` somava 1 a cada pixel carregado.
--
-- O mesmo destinatario que reabre o email dez vezes inflava a taxa de abertura
-- da campanha em dez — e a decisao de qual campanha funciona passava a usar
-- numero falso. A coluna de primeira ocorrencia ja existia
-- (`campaign_recipients.first_opened_at`, migration 20260423120024): daqui
-- para frente `campaigns.opened` conta DESTINATARIO QUE ABRIU (abertura unica)
-- e `campaign_recipients.open_count` continua contando as repeticoes.
--
-- Nada e bloqueado no caminho publico: cliente de email que recarrega a imagem
-- segue registrando evento em `campaign_events` (historico intacto).
--
-- Unica diferenca em relacao a definicao de 20260423120024: o
-- `UPDATE public.campaigns SET opened = opened + 1` passou a depender de
-- `v_recipient.first_opened_at IS NULL` (valor lido ANTES do UPDATE do
-- destinatario, portanto o estado anterior ao evento).
CREATE OR REPLACE FUNCTION public.record_campaign_event(
  _recipient_id uuid,
  _event_type text,
  _url text,
  _ip text,
  _ua text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_recipient public.campaign_recipients;
  v_event_id UUID;
BEGIN
  SELECT * INTO v_recipient FROM public.campaign_recipients WHERE id = _recipient_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recipient not found';
  END IF;

  INSERT INTO public.campaign_events (organization_id, campaign_id, recipient_id, event_type, url, ip_address, user_agent)
  VALUES (v_recipient.organization_id, v_recipient.campaign_id, _recipient_id, _event_type, _url, _ip, _ua)
  RETURNING id INTO v_event_id;

  IF _event_type = 'open' THEN
    UPDATE public.campaign_recipients
    SET open_count = open_count + 1,
        first_opened_at = COALESCE(first_opened_at, now()),
        last_opened_at = now()
    WHERE id = _recipient_id;
    -- Abertura unica: so a PRIMEIRA abertura deste destinatario entra no
    -- contador da campanha.
    IF v_recipient.first_opened_at IS NULL THEN
      UPDATE public.campaigns SET opened = opened + 1 WHERE id = v_recipient.campaign_id;
    END IF;

  ELSIF _event_type = 'click' THEN
    UPDATE public.campaign_recipients
    SET click_count = click_count + 1,
        first_clicked_at = COALESCE(first_clicked_at, now()),
        last_clicked_at = now(),
        first_opened_at = COALESCE(first_opened_at, now()),
        last_opened_at = COALESCE(last_opened_at, now())
    WHERE id = _recipient_id;

  ELSIF _event_type = 'bounce' THEN
    UPDATE public.campaign_recipients SET bounced_at = now(), status = 'bounced' WHERE id = _recipient_id;
    UPDATE public.campaigns SET bounced = bounced + 1 WHERE id = v_recipient.campaign_id;

  ELSIF _event_type = 'failed' THEN
    UPDATE public.campaign_recipients SET status = 'failed' WHERE id = _recipient_id;
    UPDATE public.campaigns SET failed = failed + 1 WHERE id = v_recipient.campaign_id;

  ELSIF _event_type = 'queued' THEN
    UPDATE public.campaign_recipients SET status = 'queued' WHERE id = _recipient_id;

  ELSIF _event_type = 'sent' THEN
    UPDATE public.campaign_recipients
      SET status = 'sent', sent_at = COALESCE(sent_at, now())
      WHERE id = _recipient_id;
    UPDATE public.campaigns SET sent = sent + 1 WHERE id = v_recipient.campaign_id;

  ELSIF _event_type = 'unsubscribe' THEN
    UPDATE public.campaign_recipients SET unsubscribed_at = now(), status = 'unsubscribed' WHERE id = _recipient_id;

  ELSIF _event_type = 'reply' THEN
    UPDATE public.campaign_recipients SET replied_at = now(), status = 'replied' WHERE id = _recipient_id;
    UPDATE public.campaigns SET replied = replied + 1 WHERE id = v_recipient.campaign_id;
  END IF;

  RETURN v_event_id;
END;
$function$;

-- CREATE OR REPLACE preserva os grants, mas as migrations 20260711182448/182609
-- fecharam esta funcao explicitamente; repetido aqui para que o estado nao
-- dependa de ordem de replay.
REVOKE EXECUTE ON FUNCTION public.record_campaign_event(uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_campaign_event(uuid, text, text, text, text) TO service_role;

-- Clique repetido na mesma janela e descartado pelo track-click
-- (CLICK_THROTTLE_MS); este indice e o que essa checagem usa.
CREATE INDEX IF NOT EXISTS idx_campaign_events_recipient_type_url_time
  ON public.campaign_events (recipient_id, event_type, occurred_at DESC);

COMMENT ON FUNCTION public.record_campaign_event(uuid, text, text, text, text) IS
  'Registra evento de campanha. Etapa 163: campaigns.opened conta abertura UNICA (primeira por destinatario); open_count conta as repeticoes.';
