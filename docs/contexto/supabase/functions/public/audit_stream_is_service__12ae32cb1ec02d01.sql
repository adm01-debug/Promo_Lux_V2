CREATE OR REPLACE FUNCTION public.audit_stream_is_service()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
  SELECT coalesce(auth.role(), '') = 'service_role'
      OR current_setting('request.jwt.claim.role', true) = 'service_role'
      OR session_user = 'postgres';
$function$
