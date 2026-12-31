CREATE OR REPLACE FUNCTION public.set_pii_rule(_org_id uuid, _category text, _action text DEFAULT 'mask'::text, _enabled boolean DEFAULT true)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode alterar regras de PII' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.pii_redaction_rules (organization_id, category, action, enabled)
  VALUES (_org_id, _category, _action, _enabled)
  ON CONFLICT ON CONSTRAINT pii_redaction_rules_unique
  DO UPDATE SET action = EXCLUDED.action, enabled = EXCLUDED.enabled, updated_at = now();

  RETURN true;
END;
$function$
