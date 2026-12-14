CREATE OR REPLACE FUNCTION public.is_org_member(_org_id uuid, _user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    public.ip_blocked_org(_user_id) IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.organization_members m
      JOIN public.organizations o ON o.id = m.organization_id
      WHERE m.organization_id = _org_id
        AND m.user_id = _user_id
        AND (
          (m.deleted_at IS NULL AND m.scim_active)
          OR o.owner_id = _user_id
        )
    );
$function$
