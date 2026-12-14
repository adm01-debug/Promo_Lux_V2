CREATE OR REPLACE FUNCTION public.pode_ver_registro(_visibility text, _owner_id uuid, _org_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case
    when auth.uid() is null then false
    when _owner_id = auth.uid() then true
    when _visibility is null or _visibility = 'org' then public.is_org_member(_org_id, auth.uid())
    when _visibility = 'team' then
      public.is_org_member(_org_id, auth.uid())
      and exists (
        select 1
        from public.team_members tm_dono
        join public.team_members tm_eu on tm_eu.team_id = tm_dono.team_id
        where tm_dono.user_id = _owner_id
          and tm_eu.user_id = auth.uid()
          and tm_dono.organization_id = _org_id
      )
    else false
  end;
$function$
