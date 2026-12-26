-- E074 / A-068: o webhook so disparava quando a linha alterada pertencia a quem
-- o cadastrou (`user_id = v_user_id`), entao o sistema integrado perdia o que os
-- colegas faziam. Agora vale qualquer linha da organizacao do webhook, e a
-- entrega fica em nome do dono do webhook (como em `enfileirar_evento_execucao`).
-- Resto do corpo igual ao de producao (guarda da exclusao de workspace, filtro
-- da lixeira e formato do payload).

create or replace function public.enqueue_webhook_event()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
DECLARE
  v_event   text;
  v_payload jsonb;
  v_org_id  uuid;
  wh        record;
BEGIN
  -- R1.7: workspace sendo apagado nao dispara webhook (a linha vai embora).
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  v_event := TG_TABLE_NAME || '.' || lower(TG_OP);
  IF TG_OP = 'DELETE' THEN
    v_org_id  := OLD.organization_id;
    v_payload := jsonb_build_object('event', v_event, 'data', to_jsonb(OLD), 'timestamp', now());
  ELSE
    v_org_id  := NEW.organization_id;
    v_payload := jsonb_build_object('event', v_event, 'data', to_jsonb(NEW), 'timestamp', now());
  END IF;

  FOR wh IN
    SELECT id, user_id FROM public.webhooks
    WHERE organization_id = v_org_id
      AND active = true
      AND deleted_at IS NULL
      AND v_event = ANY(events)
  LOOP
    INSERT INTO public.webhook_deliveries (user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
    VALUES (wh.user_id, v_org_id, wh.id, v_event, v_payload, 'pending', now());
  END LOOP;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;
