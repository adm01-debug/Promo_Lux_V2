CREATE OR REPLACE FUNCTION public.enqueue_webhook_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event    text;
  v_data     jsonb;
  v_user_id  uuid;
  v_org_id   uuid;
  v_quando   timestamptz := now();
  v_entrega  uuid;
  wh         record;
BEGIN
  v_event := TG_TABLE_NAME || '.' || lower(TG_OP);
  IF TG_OP = 'DELETE' THEN
    v_user_id := OLD.user_id;
    v_org_id  := OLD.organization_id;
    v_data    := to_jsonb(OLD);
  ELSE
    v_user_id := NEW.user_id;
    v_org_id  := NEW.organization_id;
    v_data    := to_jsonb(NEW);
  END IF;

  FOR wh IN
    SELECT id, contract_version FROM public.webhooks
    WHERE user_id = v_user_id
      AND organization_id = v_org_id
      AND active = true
      AND deleted_at IS NULL
      AND v_event = ANY(events)
  LOOP
    v_entrega := gen_random_uuid();
    INSERT INTO public.webhook_deliveries
      (id, user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
    VALUES (
      v_entrega, v_user_id, v_org_id, wh.id, v_event,
      public.webhook_envelope(wh.contract_version, v_entrega, v_event, v_data, v_org_id, v_quando),
      'pending', now()
    );
  END LOOP;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$
