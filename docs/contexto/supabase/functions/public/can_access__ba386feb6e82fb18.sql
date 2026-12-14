CREATE OR REPLACE FUNCTION public.can_access(_org_id uuid, _user_id uuid, _resource text, _action text DEFAULT 'view'::text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_role public.app_role;
  v_perm public.role_permissions;
begin
  if _user_id is null then
    return false;
  end if;

  select om.role into v_role
  from public.organization_members om
  where om.organization_id = _org_id
    and om.user_id = _user_id
    and om.deleted_at is null
  limit 1;

  if v_role is null then
    return false;
  end if;

  select * into v_perm
  from public.role_permissions rp
  where rp.organization_id = _org_id
    and rp.role = v_role
    and rp.resource = _resource
  limit 1;

  if found then
    return case _action
      when 'view'   then v_perm.can_view
      when 'create' then v_perm.can_create
      when 'update' then v_perm.can_update
      when 'delete' then v_perm.can_delete
      when 'manage' then v_perm.can_manage
      else false
    end;
  end if;

  return case v_role
    when 'admin'   then true
    when 'manager' then _action in ('view','create','update')
    when 'sdr'     then _action in ('view','create','update')
    when 'viewer'  then _action = 'view'
    else false
  end;
end;
$function$
