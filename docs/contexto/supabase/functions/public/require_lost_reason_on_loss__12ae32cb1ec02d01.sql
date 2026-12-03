CREATE OR REPLACE FUNCTION public.require_lost_reason_on_loss()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_from   text;
  v_to     text;
  v_org    uuid;
  v_reason uuid;
BEGIN
  IF NEW.stage_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT s.type INTO v_to FROM public.deal_stages s WHERE s.id = NEW.stage_id;
  IF v_to IS DISTINCT FROM 'lost' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    SELECT s.type INTO v_from FROM public.deal_stages s WHERE s.id = OLD.stage_id;
    -- Ja estava em etapa de perda: nao ha entrada nova.
    IF v_from = 'lost' THEN
      RETURN NEW;
    END IF;
  END IF;

  v_reason := NEW.lost_reason_id;
  IF v_reason IS NULL THEN
    RAISE EXCEPTION 'escolha o motivo da perda para mover o negocio para uma etapa de perda'
      USING ERRCODE = 'check_violation';
  END IF;

  -- O motivo tem de existir e pertencer a mesma organizacao do negocio,
  -- senao o relatorio passa a misturar perdas de clientes diferentes.
  v_org := NEW.organization_id;
  IF NOT EXISTS (
    SELECT 1 FROM public.deal_lost_reasons r
    WHERE r.id = v_reason
      AND (v_org IS NULL OR r.organization_id IS NULL OR r.organization_id = v_org)
  ) THEN
    RAISE EXCEPTION 'motivo da perda % nao pertence a organizacao do negocio', v_reason
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$function$
