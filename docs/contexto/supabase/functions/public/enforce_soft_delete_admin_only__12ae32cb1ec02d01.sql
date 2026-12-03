CREATE OR REPLACE FUNCTION public.enforce_soft_delete_admin_only()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid         uuid := auth.uid();
  v_entrando    boolean;
  v_saindo      boolean;
  v_org_admin   boolean;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_entrando := NEW.deleted_at IS NOT NULL;
    v_saindo   := false;
  ELSE
    v_entrando := NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL;
    v_saindo   := NEW.deleted_at IS NULL AND OLD.deleted_at IS NOT NULL;
  END IF;

  -- Nada a vigiar, ou chamada de automacao/servico.
  IF (NOT v_entrando AND NOT v_saindo) OR v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT public.has_org_role(NEW.organization_id, v_uid, 'admin') INTO v_org_admin;

  IF COALESCE(v_org_admin, false) OR public.has_role(v_uid, 'admin') THEN
    RETURN NEW;
  END IF;

  IF v_entrando THEN
    RAISE EXCEPTION
      'Somente administrador da organizacao pode excluir registros de %', TG_TABLE_NAME
      USING HINT = 'A exclusao aqui e reversivel (lixeira) e exige papel admin.',
            ERRCODE = '42501';
  END IF;

  RAISE EXCEPTION
    'Somente administrador da organizacao pode restaurar registros de %', TG_TABLE_NAME
    USING ERRCODE = '42501';
END;
$function$
