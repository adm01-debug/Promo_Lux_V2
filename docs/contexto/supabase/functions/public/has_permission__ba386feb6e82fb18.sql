CREATE OR REPLACE FUNCTION public.has_permission(_org_id uuid, _user_id uuid, _resource text, _action text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH papel AS (
    SELECT m.role
      FROM public.organization_members m
     WHERE m.organization_id = _org_id
       AND m.user_id = _user_id
       -- A-015: vinculo removido (lixeira) ou desligado pelo AD nao da papel.
       AND m.deleted_at IS NULL
       AND m.scim_active
  ),
  -- Linha editada pelo admin da organizacao, quando existe.
  editada AS (
    SELECT CASE lower(btrim(coalesce(_action, '')))
             WHEN 'view'   THEN rp.can_view
             WHEN 'create' THEN rp.can_create
             WHEN 'update' THEN rp.can_update
             WHEN 'edit'   THEN rp.can_update
             WHEN 'delete' THEN rp.can_delete
             WHEN 'manage' THEN rp.can_manage
           END AS permitido
      FROM public.role_permissions rp
      JOIN papel p ON p.role = rp.role
     WHERE rp.organization_id = _org_id
       AND rp.resource = _resource
  ),
  -- Organizacao sem linha semeada para (papel, recurso): vale o padrao, que e a
  -- copia canonica de PERMISSION_MATRIX (public.default_role_permissions()).
  padrao AS (
    SELECT CASE lower(btrim(coalesce(_action, '')))
             WHEN 'view'   THEN d.can_view
             WHEN 'create' THEN d.can_create
             WHEN 'update' THEN d.can_update
             WHEN 'edit'   THEN d.can_update
             WHEN 'delete' THEN d.can_delete
             WHEN 'manage' THEN d.can_manage
           END AS permitido
      FROM public.default_role_permissions() d
      JOIN papel p ON p.role = d.role
     WHERE d.resource = _resource
  )
  SELECT COALESCE(
    (SELECT permitido FROM editada),
    (SELECT permitido FROM padrao),
    false
  );
$function$
