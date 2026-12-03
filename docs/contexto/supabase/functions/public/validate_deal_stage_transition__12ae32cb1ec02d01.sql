CREATE OR REPLACE FUNCTION public.validate_deal_stage_transition()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_from text;
  v_to   text;
BEGIN
  IF NEW.stage_id IS NULL OR NEW.stage_id IS NOT DISTINCT FROM OLD.stage_id THEN
    RETURN NEW;
  END IF;

  SELECT s.type INTO v_from FROM public.deal_stages s WHERE s.id = OLD.stage_id;
  SELECT s.type INTO v_to   FROM public.deal_stages s WHERE s.id = NEW.stage_id;

  -- Sem etapa de origem conhecida nao ha transicao a validar.
  IF v_from IS NULL OR v_to IS NULL THEN
    RETURN NEW;
  END IF;

  IF v_from IN ('won', 'lost') AND v_to NOT IN ('won', 'lost') THEN
    RAISE EXCEPTION 'negocio fechado (%) nao volta para etapa aberta (%)', v_from, v_to
      USING ERRCODE = 'check_violation';
  END IF;

  IF v_from IN ('won', 'lost') AND v_to IN ('won', 'lost') AND v_from <> v_to THEN
    RAISE EXCEPTION 'nao e possivel trocar diretamente entre ganho e perdido (% -> %)', v_from, v_to
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END
$function$
