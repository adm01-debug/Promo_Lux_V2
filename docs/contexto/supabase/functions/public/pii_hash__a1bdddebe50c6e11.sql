CREATE OR REPLACE FUNCTION public.pii_hash(_value text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT 'h-' || substr(encode(sha256(convert_to(coalesce(_value, ''), 'UTF8')), 'hex'), 1, 32)
$function$
