CREATE OR REPLACE FUNCTION public.sync_suppression_from_recipient()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE v_reason TEXT; BEGIN IF NEW.status = 'unsubscribed' AND NEW.status IS DISTINCT FROM OLD.status THEN v_reason := 'unsubscribe'; ELSIF NEW.status = 'bounced' AND NEW.status IS DISTINCT FROM OLD.status THEN v_reason := 'bounce'; ELSE RETURN NEW; END IF; IF NEW.email IS NULL OR NEW.organization_id IS NULL THEN RETURN NEW; END IF; INSERT INTO public.email_suppressions (organization_id, email, reason, source_campaign_id, source_recipient_id) VALUES (NEW.organization_id, lower(trim(NEW.email)), v_reason, NEW.campaign_id, NEW.id) ON CONFLICT (organization_id, email) DO NOTHING; RETURN NEW; END; $function$
