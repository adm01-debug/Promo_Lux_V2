CREATE OR REPLACE FUNCTION public.validate_api_latency_alert_settings()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN IF NEW.p95_critical_ms < 1 THEN RAISE EXCEPTION 'p95_critical_ms deve ser >= 1'; END IF; IF NEW.consecutive < 1 OR NEW.consecutive > 24 THEN RAISE EXCEPTION 'consecutive deve estar entre 1 e 24'; END IF; IF NEW.cooldown_hours < 1 OR NEW.cooldown_hours > 168 THEN RAISE EXCEPTION 'cooldown_hours deve estar entre 1 e 168'; END IF; NEW.updated_at := now(); RETURN NEW; END; $function$
