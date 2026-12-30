-- Desfaz supabase/migrations/20261226103000_clique_vira_sinal_de_interesse.sql
-- (E107: clique no e-mail vira sinal de interesse).
--
-- A migration so substitui public.record_campaign_event: nao cria tabela,
-- coluna nem indice. Logo a volta e devolver o corpo da funcao como estava
-- antes, capturado da estrutura real pelo conferir-entrega.py.
--
-- ON_ERROR_STOP: se a funcao tiver dependente que impede a troca, para com
-- erro em vez de imprimir e seguir (achado no arquivo de volta da Sentinela #1038).
BEGIN;
CREATE OR REPLACE FUNCTION public.record_campaign_event(_recipient_id uuid, _event_type text, _url text, _ip text, _ua text)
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
COMMIT;
