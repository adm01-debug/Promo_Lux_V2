CREATE OR REPLACE FUNCTION public.pii_active_rules(_org_id uuid)
 RETURNS TABLE(category text, action text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.category, r.action
  FROM public.pii_redaction_rules r
  WHERE r.organization_id = _org_id AND r.enabled
  ORDER BY r.category
$function$
