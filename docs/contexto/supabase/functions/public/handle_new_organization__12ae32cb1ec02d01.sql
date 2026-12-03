CREATE OR REPLACE FUNCTION public.handle_new_organization()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ BEGIN INSERT INTO public.organization_members (organization_id, user_id, role) VALUES (NEW.id, NEW.owner_id, 'admin'); RETURN NEW; END; $function$
