CREATE OR REPLACE FUNCTION public.trg_recipient_ciclo_de_vida()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.company_id IS NOT NULL THEN
    PERFORM public.recalcular_ciclo_de_vida_empresa(NEW.company_id);
  END IF;
  RETURN NULL;
END $function$
