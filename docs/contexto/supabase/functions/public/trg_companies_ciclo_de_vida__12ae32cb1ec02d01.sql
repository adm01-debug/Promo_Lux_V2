CREATE OR REPLACE FUNCTION public.trg_companies_ciclo_de_vida()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.lifecycle_stage IS NULL THEN
    NEW.lifecycle_stage := CASE
      WHEN COALESCE(NEW.ipc_score, 0) >= public.ipc_qualified_threshold() THEN 'mql'
      ELSE 'lead'
    END;
  END IF;
  NEW.lifecycle_changed_at := COALESCE(NEW.lifecycle_changed_at, now());
  RETURN NEW;
END $function$
