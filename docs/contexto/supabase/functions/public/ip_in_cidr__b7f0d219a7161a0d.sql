CREATE OR REPLACE FUNCTION public.ip_in_cidr(_ip text, _cidr text)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
BEGIN
  IF _ip IS NULL OR _cidr IS NULL OR position('/' in _ip) > 0 THEN
    RETURN false;
  END IF;
  -- `<<=`: dentro do bloco ou igual. Sem `/` no bloco, vale o endereco exato.
  RETURN _ip::inet <<= _cidr::inet;
EXCEPTION WHEN data_exception THEN
  RETURN false;
END;
$function$
