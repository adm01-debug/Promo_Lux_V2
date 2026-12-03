CREATE OR REPLACE FUNCTION public.notify_on_enrichment()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.enriched = true AND (OLD.enriched IS NULL OR OLD.enriched = false) THEN
    INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata)
    VALUES (
      NEW.user_id,
      NEW.organization_id,   -- ← FIX: usa o org_id do próprio registro
      'enrichment',
      'Empresa enriquecida',
      'A empresa "' || NEW.name || '" foi enriquecida com sucesso.',
      jsonb_build_object('company_id', NEW.id, 'company_name', NEW.name)
    );
  END IF;
  RETURN NEW;
END;
$function$
