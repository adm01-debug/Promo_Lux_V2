CREATE OR REPLACE FUNCTION public.guard_soft_delete_apenas_admin()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF TG_OP <> 'UPDATE' THEN
    RETURN NEW;
  END IF;

  -- Sem mudanca de deleted_at: nada a guardar.
  IF NEW.deleted_at IS NOT DISTINCT FROM OLD.deleted_at THEN
    RETURN NEW;
  END IF;

  -- Exclusao (NULL -> data): mesmo privilegio que ja existia via RLS.
  IF OLD.deleted_at IS NULL THEN
    RETURN NEW;
  END IF;

  -- Daqui para baixo a linha ja estava na lixeira: restaurar ou reescrever a
  -- data e ato administrativo. Sem JWT = service_role/cron.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF NOT public.has_org_role(NEW.organization_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION
      'somente admin pode restaurar ou alterar a exclusao de um registro na lixeira (tabela %)',
      TG_TABLE_NAME
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$function$
