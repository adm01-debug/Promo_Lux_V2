CREATE OR REPLACE FUNCTION public.aal2_quando_mfa_obrigatorio()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
  SELECT COALESCE(
    (SELECT f.is_enabled FROM public.feature_flags f WHERE f.flag_key = 'require_admin_mfa'),
    false
  ) IS NOT TRUE
  OR COALESCE((auth.jwt() ->> 'aal') = 'aal2', false);
$function$
