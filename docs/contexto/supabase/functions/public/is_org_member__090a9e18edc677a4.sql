CREATE OR REPLACE FUNCTION public.is_org_member(_org_id uuid, _user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    public.ip_blocked_org(_user_id) IS NULL
    AND EXISTS(
      SELECT 1 FROM public.organization_members
      WHERE organization_id = _org_id AND user_id = _user_id
    );
$function$
