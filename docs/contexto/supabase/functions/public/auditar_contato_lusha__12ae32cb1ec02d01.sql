CREATE OR REPLACE FUNCTION public.auditar_contato_lusha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_old jsonb;
  v_new jsonb;
  v_acao public.audit_action;
  v_campos jsonb;
  v_record_id uuid;
  v_org_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old := to_jsonb(OLD) - 'raw_lusha_payload' - 'raw_leadcontact_email' - 'raw_leadcontact_phone';
    v_acao := 'delete';
    v_record_id := OLD.id;
    v_org_id := OLD.organization_id;
  ELSE
    v_record_id := NEW.id;
    v_org_id := NEW.organization_id;
    v_new := to_jsonb(NEW) - 'raw_lusha_payload' - 'raw_leadcontact_email' - 'raw_leadcontact_phone';
    v_new := v_new || jsonb_build_object(
      'email', public.mascarar_contato_lusha(NEW.email),
      'phone_raw', public.mascarar_contato_lusha(NEW.phone_raw),
      'phone_formatted', public.mascarar_contato_lusha(NEW.phone_formatted)
    );
    v_acao := CASE WHEN TG_OP = 'INSERT' THEN 'create'::public.audit_action ELSE 'update'::public.audit_action END;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD) - 'raw_lusha_payload' - 'raw_leadcontact_email' - 'raw_leadcontact_phone';
    v_old := v_old || jsonb_build_object(
      'email', public.mascarar_contato_lusha(OLD.email),
      'phone_raw', public.mascarar_contato_lusha(OLD.phone_raw),
      'phone_formatted', public.mascarar_contato_lusha(OLD.phone_formatted)
    );
    IF (v_old - 'updated_at') = (v_new - 'updated_at') THEN
      RETURN NEW;
    END IF;
    SELECT jsonb_object_agg(k, v_new -> k)
      INTO v_campos
      FROM jsonb_object_keys(v_new) AS k
     WHERE (v_new -> k) IS DISTINCT FROM (v_old -> k)
       AND k <> 'updated_at';
    IF v_campos IS NULL THEN
      RETURN NEW;
    END IF;
  ELSE
    v_campos := '[]'::jsonb;
  END IF;

  BEGIN
    INSERT INTO public.audit_logs (actor_id, table_name, record_id, action, old_data, new_data, organization_id, metadata)
    VALUES (
      auth.uid(),
      'lusha_contacts',
      v_record_id,
      v_acao,
      v_old,
      v_new,
      v_org_id,
      jsonb_build_object('origin', 'trg_audit_lusha_contacts', 'changed', v_campos)
    );
  EXCEPTION WHEN foreign_key_violation OR check_violation OR not_null_violation THEN
    RAISE WARNING 'auditoria de lusha_contacts ignorada (contato %, org %): %', v_record_id, v_org_id, SQLERRM;
  END;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $function$
