CREATE OR REPLACE FUNCTION public.normalize_suppression_email()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN NEW.email := lower(trim(NEW.email)); RETURN NEW; END; $function$
