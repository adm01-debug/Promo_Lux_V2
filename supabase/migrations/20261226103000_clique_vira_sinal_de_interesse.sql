-- E107 (A-117) — clique em campanha vira sinal de interesse
--
-- Decisão D29 (opção A): clique gera sinal; abertura de e-mail não.
-- Antes, `track-click` gravava só `campaign_events`; o vendedor não via
-- quem clicou na lista de sinais e não sabia por quem ligar primeiro.
--
-- Um sinal por destinatário e campanha (garantido no próprio registro do
-- evento) e nada é gerado quando o destinatário não tem `company_id`.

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
    -- contador da campanha. Sem esta guarda, cada abertura somaria de novo
    -- (a funcao de producao ja tinha a condicao; ela nao pode ser perdida).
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

    -- E107 (A-117): o primeiro clique do destinatário vira sinal de interesse
    -- da empresa. Um sinal por destinatário e campanha: o clique repetido
    -- atualiza o contador em campaign_recipients, não duplica a lista.
    IF v_recipient.company_id IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM public.intent_signals s
         WHERE s.type = 'content_engagement'
           AND s.organization_id = v_recipient.organization_id
           AND s.metadata->>'campaign_id' = v_recipient.campaign_id::text
           AND s.metadata->>'recipient_id' = v_recipient.id::text
       ) THEN
      INSERT INTO public.intent_signals (company_id, company_name, type, signal, strength, details, metadata, user_id, organization_id)
      SELECT v_recipient.company_id, c.name, 'content_engagement',
             'Clicou no e-mail da campanha ' || COALESCE(cp.name, ''),
             'medium',
             COALESCE(v_recipient.full_name, v_recipient.email) || ' abriu um link do e-mail.',
             jsonb_build_object('campaign_id', v_recipient.campaign_id, 'recipient_id', v_recipient.id, 'url', _url),
             v_recipient.user_id, v_recipient.organization_id
      FROM public.companies c, public.campaigns cp
      WHERE c.id = v_recipient.company_id AND cp.id = v_recipient.campaign_id;
    END IF;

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
