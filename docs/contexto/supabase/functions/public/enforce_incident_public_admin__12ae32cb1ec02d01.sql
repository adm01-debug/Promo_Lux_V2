CREATE OR REPLACE FUNCTION public.enforce_incident_public_admin()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.is_public, false) = false then
      return new;
    end if;
  elsif coalesce(new.is_public, false) = coalesce(old.is_public, false) then
    return new;
  end if;

  if current_user <> 'authenticated' then
    return new;
  end if;

  if auth.uid() is null
     or not public.has_org_role(new.organization_id, auth.uid(), 'admin') then
    raise exception
      'Apenas admin da organizacao pode divulgar um incidente na pagina publica de status'
      using errcode = '42501';
  end if;

  return new;
end;
$function$
