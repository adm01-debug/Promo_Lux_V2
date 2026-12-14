CREATE OR REPLACE FUNCTION public.garante_org_existente_no_log()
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
