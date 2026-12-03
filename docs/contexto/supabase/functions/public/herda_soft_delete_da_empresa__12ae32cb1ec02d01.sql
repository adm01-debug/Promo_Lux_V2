CREATE OR REPLACE FUNCTION public.herda_soft_delete_da_empresa()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.deleted_at IS NULL AND NEW.company_id IS NOT NULL THEN
    SELECT c.deleted_at INTO NEW.deleted_at
      FROM public.companies c
     WHERE c.id = NEW.company_id;
  END IF;
  RETURN NEW;
END;
$function$
