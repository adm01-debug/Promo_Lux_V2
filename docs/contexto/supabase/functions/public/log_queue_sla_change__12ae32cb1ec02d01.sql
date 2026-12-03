CREATE OR REPLACE FUNCTION public.log_queue_sla_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ BEGIN IF TG_OP = 'INSERT' THEN INSERT INTO public.queue_sla_history (queue_kind, old_sla_seconds, new_sla_seconds, source, changed_by) VALUES (NEW.queue_kind, NULL, NEW.sla_seconds, NEW.source, auth.uid()); RETURN NEW; END IF; IF NEW.sla_seconds IS DISTINCT FROM OLD.sla_seconds THEN INSERT INTO public.queue_sla_history (queue_kind, old_sla_seconds, new_sla_seconds, source, changed_by) VALUES (NEW.queue_kind, OLD.sla_seconds, NEW.sla_seconds, NEW.source, auth.uid()); END IF; RETURN NEW; END; $function$
