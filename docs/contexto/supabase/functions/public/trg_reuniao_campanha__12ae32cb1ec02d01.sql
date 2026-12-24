CREATE OR REPLACE FUNCTION public.trg_reuniao_campanha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- R1.7: campanha de reuniao nao nasce para workspace sendo apagado.
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NEW.lifecycle_stage = 'cliente'
     AND OLD.lifecycle_stage IS DISTINCT FROM 'cliente' THEN
    PERFORM public.registrar_reuniao_campanha(
      NEW.id,
      (SELECT d.id FROM public.deals d
        WHERE d.company_id = NEW.id
          AND d.organization_id = NEW.organization_id
          AND d.deleted_at IS NULL
          AND EXISTS (SELECT 1 FROM public.deal_stages s
                       WHERE s.id = d.stage_id AND s.type = 'won')
        ORDER BY d.closed_at DESC NULLS LAST
        LIMIT 1)
    );
  END IF;
  RETURN NEW;
END;
$function$
