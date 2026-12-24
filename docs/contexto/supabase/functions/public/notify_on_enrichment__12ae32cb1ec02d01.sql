CREATE OR REPLACE FUNCTION public.notify_on_enrichment()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- R1.7: notificacao para linha de workspace sendo apagado nao serve a ninguem.
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NEW.enriched = true AND (OLD.enriched IS NULL OR OLD.enriched = false)
     AND public.quer_notificacao(NEW.user_id, 'enrichment') THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, metadata)
    VALUES (
      NEW.organization_id,
      NEW.user_id,
      'enrichment',
      'Empresa enriquecida',
      'A empresa "' || NEW.name || '" foi enriquecida com sucesso.',
      jsonb_build_object('company_id', NEW.id, 'company_name', NEW.name)
    );
  END IF;
  RETURN NEW;
END;
$function$
