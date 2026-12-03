CREATE OR REPLACE FUNCTION public.pii_redact_text(_org_id uuid, _value text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _v text := coalesce(_value, '');
  _r record;
BEGIN
  IF _v = '' THEN
    RETURN _v;
  END IF;

  FOR _r IN SELECT * FROM public.pii_active_rules(_org_id) LOOP
    _v := public.pii_apply_category(_v, _r.category, _r.action);
  END LOOP;

  RETURN _v;
END;
$function$
