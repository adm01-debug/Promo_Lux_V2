CREATE OR REPLACE FUNCTION public.default_org_for_current_user()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT organization_id
  FROM public.organization_members
  WHERE user_id = auth.uid()
    -- A-015: vinculo morto nao escolhe a organizacao padrao.
    AND deleted_at IS NULL
    AND scim_active
  ORDER BY created_at ASC
  LIMIT 1;
$function$
