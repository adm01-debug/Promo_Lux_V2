CREATE OR REPLACE FUNCTION public.touch_api_key(_key_id uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  UPDATE public.api_keys SET last_used_at=now() WHERE id=_key_id;
$function$
