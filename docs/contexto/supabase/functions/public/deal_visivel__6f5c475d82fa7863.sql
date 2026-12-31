CREATE OR REPLACE FUNCTION public.deal_visivel(_company_id uuid, _owner_id uuid, _org_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  -- Negocio sem empresa: herda o padrao 'org' (todos os membros da organizacao),
  -- que e o comportamento atual e o que a E106 manda preservar.
  select case
    when _company_id is null then true
    else exists (
      select 1
      from public.companies c
      where c.id = _company_id
        and c.deleted_at is null
        and public.pode_ver_registro(c.visibility, c.user_id, c.organization_id)
    )
  end;
$function$
