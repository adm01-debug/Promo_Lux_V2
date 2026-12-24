CREATE OR REPLACE FUNCTION public.log_deal_stage_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE old_name text; new_name text;
BEGIN
  -- R1.7: etapa de negocio de workspace sendo apagado nao gera atividade.
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NEW.stage_id IS DISTINCT FROM OLD.stage_id THEN
    SELECT name INTO old_name FROM public.deal_stages WHERE id = OLD.stage_id;
    SELECT name INTO new_name FROM public.deal_stages WHERE id = NEW.stage_id;
    INSERT INTO public.deal_activities (organization_id, user_id, deal_id, type, title, content, metadata)
    VALUES (NEW.organization_id, NEW.user_id, NEW.id, 'stage_change', 'Estagio alterado',
      COALESCE(old_name,'?') || ' -> ' || COALESCE(new_name,'?'),
      jsonb_build_object('from', OLD.stage_id, 'to', NEW.stage_id));
  END IF;
  RETURN NEW;
END $function$
