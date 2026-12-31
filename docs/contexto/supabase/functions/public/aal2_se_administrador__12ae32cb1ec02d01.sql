CREATE OR REPLACE FUNCTION public.aal2_se_administrador()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN true
    WHEN public.aal2_quando_mfa_obrigatorio() THEN true
    ELSE NOT COALESCE((public.admin_mfa_policy() ->> 'is_admin')::boolean, false)
  END;
$function$
