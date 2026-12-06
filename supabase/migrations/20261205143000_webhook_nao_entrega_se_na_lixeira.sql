-- Lixeira (ADR-008): `webhooks` ganhou `deleted_at` em 20261121083400, mas o
-- gatilho `enqueue_webhook_event` continuou filtrando apenas `active = true`.
-- Resultado: webhook apagado (na lixeira) seguia enfileirando entregas para a
-- URL externa por ate 30 dias, ate o expurgo. Aqui o gatilho passa a ignorar
-- linhas na lixeira, na origem.
CREATE OR REPLACE FUNCTION public.enqueue_webhook_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event   text;
  v_payload jsonb;
  v_user_id uuid;
  v_org_id  uuid;
  wh        record;
BEGIN
  v_event := TG_TABLE_NAME || '.' || lower(TG_OP);
  IF TG_OP = 'DELETE' THEN
    v_user_id := OLD.user_id;
    v_org_id  := OLD.organization_id;
    v_payload := jsonb_build_object('event', v_event, 'data', to_jsonb(OLD), 'timestamp', now());
  ELSE
    v_user_id := NEW.user_id;
    v_org_id  := NEW.organization_id;
    v_payload := jsonb_build_object('event', v_event, 'data', to_jsonb(NEW), 'timestamp', now());
  END IF;

  FOR wh IN
    SELECT id FROM public.webhooks
    WHERE user_id = v_user_id
      AND organization_id = v_org_id
      AND active = true
      AND deleted_at IS NULL
      AND v_event = ANY(events)
  LOOP
    INSERT INTO public.webhook_deliveries (user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
    VALUES (v_user_id, v_org_id, wh.id, v_event, v_payload, 'pending', now());
  END LOOP;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;

-- Gatilho de sistema: nao deve ser chamavel pelas roles de API.
REVOKE EXECUTE ON FUNCTION public.enqueue_webhook_event() FROM anon, authenticated;
