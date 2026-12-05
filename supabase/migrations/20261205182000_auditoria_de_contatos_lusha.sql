-- Item 16 da reverificacao de 2026-12-05.
-- `docs` promete trilha de auditoria nos dados de contato, mas `lusha_contacts`
-- guarda nome, e-mail, telefone e perfil de LinkedIn sem nenhum registro de
-- quem viu ou alterou. O gatilho grava em `audit_logs` e reduz o conteudo a
-- campos de controle: e-mail/telefone entram mascarados, nunca em claro.
--
-- `actor_id` fica nulo porque o gatilho roda como SECURITY DEFINER e o
-- service_role nao tem `sub` no JWT; `new_data.metadata.origin` diz a origem e
-- `auth.uid()` e aproveitado quando existe (escrita via usuario autenticado).

CREATE OR REPLACE FUNCTION public.mascarar_contato_lusha(_valor text) RETURNS text
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE
    WHEN _valor IS NULL OR _valor = '' THEN NULL
    WHEN position('@' in _valor) > 1 THEN
      left(_valor, 1) || repeat('*', greatest(position('@' in _valor) - 2, 1)) || substring(_valor from position('@' in _valor))
    ELSE
      repeat('*', greatest(length(_valor) - 4, 0)) || right(_valor, 4)
  END
$$;

CREATE OR REPLACE FUNCTION public.auditar_contato_lusha()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
    -- Sem mudanca real nao gera linha de auditoria. `updated_at` muda de
    -- proposito em reenriquecimentos e sozinho nao e alteracao de dado.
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

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;

DROP TRIGGER IF EXISTS trg_audit_lusha_contacts ON public.lusha_contacts;
CREATE TRIGGER trg_audit_lusha_contacts
  AFTER INSERT OR UPDATE OR DELETE ON public.lusha_contacts
  FOR EACH ROW EXECUTE FUNCTION public.auditar_contato_lusha();

REVOKE ALL ON FUNCTION public.auditar_contato_lusha() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.mascarar_contato_lusha(text) FROM public, anon, authenticated;
