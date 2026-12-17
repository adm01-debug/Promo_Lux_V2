-- Corrige public.notify_on_enrichment(): a notificação de empresa enriquecida
-- era inserida sem organization_id, caindo no default da coluna
-- (default_org_for_current_user(), que depende de auth.uid()).
--
-- Efeito do bug:
--   1. Rodando como service_role ou por cron (auth.uid() nulo), o default sai
--      NULL e o INSERT viola o NOT NULL — como o gatilho é AFTER/BEFORE na
--      mesma transação, o UPDATE da empresa inteiro falha. Enriquecer empresa
--      por rotina de servidor quebrava.
--   2. Com usuário em mais de uma organização, a notificação ia para a
--      primeira organização dele, não para a dona da empresa.
--
-- Correção: usar NEW.organization_id, que é NOT NULL em public.companies.
CREATE OR REPLACE FUNCTION public.notify_on_enrichment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.enriched = true AND (OLD.enriched IS NULL OR OLD.enriched = false) THEN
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
$function$;

REVOKE ALL ON FUNCTION public.notify_on_enrichment() FROM PUBLIC, anon;
