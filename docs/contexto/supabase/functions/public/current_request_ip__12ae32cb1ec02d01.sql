CREATE OR REPLACE FUNCTION public.current_request_ip()
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  _raw text;
BEGIN
  BEGIN
    _raw := COALESCE(
      current_setting('request.headers', true)::json ->> 'x-forwarded-for',
      current_setting('request.headers', true)::json ->> 'x-real-ip',
      ''
    );
  EXCEPTION WHEN others THEN
    _raw := '';
  END;
  _raw := trim(split_part(COALESCE(_raw, ''), ',', 1));
  RETURN NULLIF(_raw, '');
END;
$function$
