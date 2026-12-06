CREATE OR REPLACE FUNCTION public.current_request_ip()
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  _real text;
  _fwd  text;
  _partes text[];
BEGIN
  BEGIN
    _real := current_setting('request.headers', true)::json ->> 'x-real-ip';
    _fwd  := current_setting('request.headers', true)::json ->> 'x-forwarded-for';
  EXCEPTION WHEN others THEN
    _real := NULL;
    _fwd  := NULL;
  END;

  IF NULLIF(trim(COALESCE(_real, '')), '') IS NOT NULL THEN
    RETURN trim(_real);
  END IF;

  -- string_to_array + filtro de vazios: o ultimo e o escrito pelo proxy.
  SELECT array_agg(p) INTO _partes
  FROM unnest(string_to_array(COALESCE(_fwd, ''), ',')) AS p
  WHERE NULLIF(trim(p), '') IS NOT NULL;

  IF _partes IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN trim(_partes[array_length(_partes, 1)]);
END;
$function$
