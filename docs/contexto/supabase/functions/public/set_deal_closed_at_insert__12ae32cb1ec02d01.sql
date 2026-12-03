CREATE OR REPLACE FUNCTION public.set_deal_closed_at_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_type text;
BEGIN
  IF NEW.stage_id IS NULL OR NEW.closed_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  SELECT s.type INTO v_type
  FROM public.deal_stages s
  WHERE s.id = NEW.stage_id;

  IF v_type IN ('won', 'lost') THEN
    NEW.closed_at := now();
  END IF;

  RETURN NEW;
END
$function$
