CREATE OR REPLACE FUNCTION public.mark_email_template_used(_template_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.email_templates
     SET usage_count = usage_count + 1,
         last_used_at = now()
   WHERE id = _template_id
     AND deleted_at IS NULL
     AND public.is_org_member(organization_id, auth.uid());
  IF NOT FOUND THEN
    RAISE EXCEPTION 'template inexistente ou sem permissao';
  END IF;
END;
$function$
