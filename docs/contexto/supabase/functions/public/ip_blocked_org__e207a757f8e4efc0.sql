CREATE OR REPLACE FUNCTION public.ip_blocked_org(_user_id uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT o.id
  FROM public.organization_members m
  JOIN public.organizations o ON o.id = m.organization_id
  WHERE m.user_id = _user_id
    -- A-015: so vinculo vivo decide bloqueio por IP.
    AND m.deleted_at IS NULL
    AND m.scim_active
    AND COALESCE(o.ip_allowlist_enabled, false)
    AND NOT public.is_ip_allowed(o.id, public.current_request_ip())
  LIMIT 1;
$function$
