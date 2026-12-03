CREATE OR REPLACE FUNCTION public.set_deal_closed_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_type text;
BEGIN
  IF NEW.stage_id IS NULL OR NEW.stage_id IS NOT DISTINCT FROM OLD.stage_id THEN
    RETURN NEW;
  END IF;

  SELECT s.type INTO v_type
  FROM public.deal_stages s
  WHERE s.id = NEW.stage_id;

  IF v_type IN ('won', 'lost') THEN
    -- Nao sobrescreve uma data ja registrada (reentrada na mesma etapa fechada).
    IF NEW.closed_at IS NULL THEN
      NEW.closed_at := now();
    END IF;
  ELSE
    -- Voltou para etapa aberta (ou a etapa sumiu): deixa de estar fechado.
    NEW.closed_at := NULL;
  END IF;

  RETURN NEW;
END
$function$
