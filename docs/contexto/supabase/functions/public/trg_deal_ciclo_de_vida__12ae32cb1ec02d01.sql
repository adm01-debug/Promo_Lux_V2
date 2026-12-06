CREATE OR REPLACE FUNCTION public.trg_deal_ciclo_de_vida()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.company_id IS NOT NULL THEN
      PERFORM public.recalcular_ciclo_de_vida_empresa(OLD.company_id);
    END IF;
    RETURN NULL;
  END IF;

  IF NEW.company_id IS NOT NULL THEN
    PERFORM public.recalcular_ciclo_de_vida_empresa(NEW.company_id);
  END IF;
  -- Negocio movido de empresa: a antiga tambem precisa ser recalculada.
  IF TG_OP = 'UPDATE' AND OLD.company_id IS DISTINCT FROM NEW.company_id
     AND OLD.company_id IS NOT NULL THEN
    PERFORM public.recalcular_ciclo_de_vida_empresa(OLD.company_id);
  END IF;
  RETURN NULL;
END $function$
