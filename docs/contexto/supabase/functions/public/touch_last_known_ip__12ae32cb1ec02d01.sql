CREATE OR REPLACE FUNCTION public.touch_last_known_ip()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _ip text;
  _org_id uuid;
BEGIN
  BEGIN
    _ip := split_part(
      COALESCE(
        current_setting('request.headers', true)::json ->> 'x-forwarded-for',
        current_setting('request.headers', true)::json ->> 'x-real-ip',
        ''
      ), ',', 1);
  EXCEPTION WHEN others THEN
    _ip := NULL;
  END;
  IF _ip IS NULL OR _ip = '' THEN RETURN; END IF;

  SELECT organization_id INTO _org_id
  FROM public.organization_members WHERE user_id = auth.uid() LIMIT 1;
  IF _org_id IS NULL THEN RETURN; END IF;

  UPDATE public.organizations SET last_known_ip = trim(_ip) WHERE id = _org_id;
END;
$function$
