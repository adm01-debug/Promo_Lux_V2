CREATE OR REPLACE FUNCTION public.trg_companies_score_ciclo_de_vida()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Depois do UPDATE: o recalculo precisa enxergar o score novo.
  PERFORM public.recalcular_ciclo_de_vida_empresa(NEW.id);
  RETURN NULL;
END $function$
