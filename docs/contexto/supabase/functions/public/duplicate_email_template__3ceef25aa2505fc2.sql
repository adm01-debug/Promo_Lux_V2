CREATE OR REPLACE FUNCTION public.duplicate_email_template(_template_id uuid, _name text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_src public.email_templates%ROWTYPE;
  v_new_id uuid;
  v_name text;
BEGIN
  SELECT * INTO v_src FROM public.email_templates WHERE id = _template_id AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'template inexistente';
  END IF;
  IF NOT public.is_org_member(v_src.organization_id, auth.uid()) THEN
    RAISE EXCEPTION 'sem permissao na organizacao';
  END IF;

  v_name := COALESCE(NULLIF(trim(_name), ''), v_src.name || ' (v' || (v_src.version + 1) || ')');

  INSERT INTO public.email_templates (
    organization_id, user_id, name, description, category, subject, body,
    sequence, variables, tags, version
  ) VALUES (
    v_src.organization_id, auth.uid(), v_name, v_src.description, v_src.category,
    v_src.subject, v_src.body, v_src.sequence, v_src.variables, v_src.tags,
    v_src.version + 1
  )
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$function$
