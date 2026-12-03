CREATE OR REPLACE FUNCTION public.pii_redact_jsonb(_org_id uuid, _data jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public._pii_redact_jsonb(_org_id, _data, 0)
$function$
