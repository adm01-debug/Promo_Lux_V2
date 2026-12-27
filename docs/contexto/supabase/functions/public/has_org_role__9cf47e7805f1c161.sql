CREATE OR REPLACE FUNCTION public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role)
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
        AND (
          _min_role = 'viewer'::app_role
          OR (_min_role = 'sdr'::app_role AND m.role IN ('sdr', 'manager', 'admin'))
          OR (_min_role = 'manager'::app_role AND m.role IN ('manager', 'admin'))
          OR (_min_role = 'admin'::app_role AND m.role = 'admin')
        )
    );
$function$
