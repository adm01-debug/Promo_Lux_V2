CREATE OR REPLACE FUNCTION public.validate_ipc_score()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN IF NEW.ipc_score IS NOT NULL AND (NEW.ipc_score < 0 OR NEW.ipc_score > 100) THEN RAISE EXCEPTION 'ipc_score must be between 0 and 100, got %', NEW.ipc_score; END IF; RETURN NEW; END; $function$
