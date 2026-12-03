CREATE OR REPLACE FUNCTION public.is_service_role()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN (
    current_setting('request.jwt.role', true) = 'service_role'
    OR current_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')
  );
END;
$function$
