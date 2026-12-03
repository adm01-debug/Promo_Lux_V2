CREATE OR REPLACE FUNCTION public.log_deal_stage_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE old_name text; new_name text;
BEGIN
  IF NEW.stage_id IS DISTINCT FROM OLD.stage_id THEN
    SELECT name INTO old_name FROM public.deal_stages WHERE id = OLD.stage_id;
    SELECT name INTO new_name FROM public.deal_stages WHERE id = NEW.stage_id;
    INSERT INTO public.deal_activities (user_id, organization_id, deal_id, type, title, content, metadata)
    VALUES (
      NEW.user_id,
      NEW.organization_id,   -- ← FIX
      NEW.id,
      'stage_change',
      'Estágio alterado',
      COALESCE(old_name,'?') || ' → ' || COALESCE(new_name,'?'),
      jsonb_build_object('from', OLD.stage_id, 'to', NEW.stage_id)
    );
  END IF;
  RETURN NEW;
END;
$function$
