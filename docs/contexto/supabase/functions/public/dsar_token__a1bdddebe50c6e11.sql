CREATE OR REPLACE FUNCTION public.dsar_token(_value text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT 'erased-' || substr(encode(sha256(lower(btrim(coalesce(_value, '')))::bytea), 'hex'), 1, 24)
$function$
