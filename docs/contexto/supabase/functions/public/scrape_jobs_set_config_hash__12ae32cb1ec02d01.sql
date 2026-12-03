CREATE OR REPLACE FUNCTION public.scrape_jobs_set_config_hash()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN IF NEW.config IS NOT NULL THEN NEW.config_hash := md5(NEW.config::text); END IF; IF NEW.trace_id IS NULL THEN NEW.trace_id := gen_random_uuid(); END IF; RETURN NEW; END; $function$
