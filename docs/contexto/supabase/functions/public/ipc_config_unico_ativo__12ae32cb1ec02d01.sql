CREATE OR REPLACE FUNCTION public.ipc_config_unico_ativo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF COALESCE(NEW.is_active, false) THEN
    UPDATE public.ipc_config
       SET is_active = false,
           updated_at = now()
     WHERE organization_id = NEW.organization_id
       AND is_active
       AND id <> NEW.id;
  END IF;
  RETURN NEW;
END;
$function$
