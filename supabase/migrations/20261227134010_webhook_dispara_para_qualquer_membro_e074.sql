-- E074 / A-068: o webhook so disparava quando a linha alterada pertencia a quem
-- o cadastrou (`user_id = v_user_id`), entao o sistema integrado perdia o que os
-- colegas faziam. Agora vale qualquer linha da organizacao do webhook, e a
-- entrega fica em nome do dono do webhook (como em `enfileirar_evento_execucao`).
-- Guarda da exclusao de workspace e filtro da lixeira iguais aos de producao.
--
-- Tem de ficar DEPOIS da 20261226021500 (PR #793, versao de contrato), que
-- redefine a mesma funcao: esta junta as duas. Com `webhook_envelope` no banco,
-- o corpo sai na versao do cadastro; sem ela, sai o v1 de sempre.

create or replace function public.enqueue_webhook_event()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
DECLARE
  v_event   text;
  v_data    jsonb;
  v_payload jsonb;
  v_org_id  uuid;
  v_quando  timestamptz := now();
  v_entrega uuid;
  wh        record;
BEGIN
  -- R1.7: workspace sendo apagado nao dispara webhook (a linha vai embora).
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  v_event := TG_TABLE_NAME || '.' || lower(TG_OP);
  IF TG_OP = 'DELETE' THEN
    v_org_id := OLD.organization_id;
    v_data   := to_jsonb(OLD);
  ELSE
    v_org_id := NEW.organization_id;
    v_data   := to_jsonb(NEW);
  END IF;

  FOR wh IN
    -- to_jsonb: a coluna contract_version pode ainda nao existir.
    SELECT w.id, w.user_id, to_jsonb(w) ->> 'contract_version' AS contract_version
      FROM public.webhooks w
     WHERE w.organization_id = v_org_id
       AND w.active = true
       AND w.deleted_at IS NULL
       AND v_event = ANY(w.events)
  LOOP
    v_entrega := gen_random_uuid();  -- a v2 leva o id da entrega no corpo
    IF to_regprocedure('public.webhook_envelope(text,uuid,text,jsonb,uuid,timestamptz)') IS NOT NULL THEN
      v_payload := public.webhook_envelope(wh.contract_version, v_entrega, v_event, v_data, v_org_id, v_quando);
    ELSE
      v_payload := jsonb_build_object('event', v_event, 'data', v_data, 'timestamp', v_quando);
    END IF;
    INSERT INTO public.webhook_deliveries (id, user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
    VALUES (v_entrega, wh.user_id, v_org_id, wh.id, v_event, v_payload, 'pending', now());
  END LOOP;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;
