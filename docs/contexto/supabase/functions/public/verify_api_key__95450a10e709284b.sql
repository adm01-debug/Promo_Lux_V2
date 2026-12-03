CREATE OR REPLACE FUNCTION public.verify_api_key(_key_hash text)
 RETURNS TABLE(user_id uuid, scopes text[], key_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT user_id, scopes, id FROM public.api_keys WHERE key_hash=_key_hash AND active=true AND (expires_at IS NULL OR expires_at>now()) LIMIT 1;
$function$
