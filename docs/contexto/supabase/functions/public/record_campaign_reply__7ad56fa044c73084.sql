CREATE OR REPLACE FUNCTION public.record_campaign_reply(_provider text, _provider_message_id text, _thread_id text, _in_reply_to text, _from_email text, _from_name text, _subject text, _snippet text, _body text, _received_at timestamp with time zone, _email_account_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_msg public.campaign_messages; v_reply_id UUID;
BEGIN
  SELECT id INTO v_reply_id FROM public.campaign_replies WHERE provider = _provider AND provider_message_id = _provider_message_id;
  IF FOUND THEN RETURN v_reply_id; END IF;
  IF _in_reply_to IS NOT NULL THEN SELECT * INTO v_msg FROM public.campaign_messages WHERE rfc822_message_id = _in_reply_to LIMIT 1; END IF;
  IF NOT FOUND AND _thread_id IS NOT NULL THEN SELECT * INTO v_msg FROM public.campaign_messages WHERE thread_id = _thread_id ORDER BY sent_at DESC LIMIT 1; END IF;
  IF NOT FOUND THEN RETURN NULL; END IF;
  INSERT INTO public.campaign_replies (organization_id, campaign_id, recipient_id, message_id, email_account_id, provider, provider_message_id, thread_id, in_reply_to, from_email, from_name, subject, snippet, body_text, received_at)
  VALUES (v_msg.organization_id, v_msg.campaign_id, v_msg.recipient_id, v_msg.id, _email_account_id, _provider, _provider_message_id, _thread_id, _in_reply_to, _from_email, _from_name, _subject, _snippet, _body, _received_at) RETURNING id INTO v_reply_id;
  PERFORM public.record_campaign_event(v_msg.recipient_id, 'reply', NULL, NULL, NULL);
  RETURN v_reply_id;
END;
$function$
