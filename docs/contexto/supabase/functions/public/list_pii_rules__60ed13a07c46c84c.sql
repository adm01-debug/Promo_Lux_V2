CREATE OR REPLACE FUNCTION public.list_pii_rules(_org_id uuid)
 RETURNS TABLE(category text, action text, enabled boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode listar regras de PII' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.pii_redaction_rules AS t (organization_id, category, action, enabled)
  SELECT _org_id, c.cat, 'mask', true
  FROM unnest(ARRAY['email', 'phone', 'cpf', 'cnpj', 'credit_card', 'secret']) AS c(cat)
  ON CONFLICT ON CONSTRAINT pii_redaction_rules_unique DO NOTHING;

  RETURN QUERY
  SELECT r.category, r.action, r.enabled
  FROM public.pii_redaction_rules r
  WHERE r.organization_id = _org_id
  ORDER BY r.category;
END;
$function$
