CREATE OR REPLACE FUNCTION public.seed_role_permissions()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.role_permissions
    (organization_id, role, resource, can_view, can_create, can_update, can_delete, can_manage)
  select new.id, d.role, d.resource, d.can_view, d.can_create, d.can_update, d.can_delete, d.can_manage
  from public.default_role_permissions() d
  on conflict (organization_id, role, resource) do nothing;
  return new;
end;
$function$
