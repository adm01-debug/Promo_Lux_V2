CREATE OR REPLACE FUNCTION public.propaga_soft_delete_stakeholders()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
    UPDATE public.stakeholders
       SET deleted_at = NEW.deleted_at
     WHERE company_id = NEW.id
       AND deleted_at IS NULL;
  ELSIF NEW.deleted_at IS NULL AND OLD.deleted_at IS NOT NULL THEN
    UPDATE public.stakeholders
       SET deleted_at = NULL
     WHERE company_id = NEW.id
       AND deleted_at = OLD.deleted_at;
  END IF;
  RETURN NEW;
END;
$function$
