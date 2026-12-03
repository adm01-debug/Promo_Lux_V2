CREATE OR REPLACE FUNCTION public.circuit_breaker_settings_touch()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN NEW.updated_at := now(); RETURN NEW; END; $function$
