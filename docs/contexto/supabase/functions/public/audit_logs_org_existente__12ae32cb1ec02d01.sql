CREATE OR REPLACE FUNCTION public.audit_logs_org_existente()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.organization_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = NEW.organization_id) THEN
    NEW.organization_id := NULL;
  END IF;
  RETURN NEW;
END;
$function$
