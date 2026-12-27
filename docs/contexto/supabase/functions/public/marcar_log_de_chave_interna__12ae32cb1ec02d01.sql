CREATE OR REPLACE FUNCTION public.marcar_log_de_chave_interna()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.interna := COALESCE(
    (SELECT k.interna FROM public.api_keys k WHERE k.id = NEW.api_key_id), false);
  RETURN NEW;
END;
$function$
