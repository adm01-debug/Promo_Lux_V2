CREATE OR REPLACE FUNCTION public.ip_in_cidr(_ip text, _cidr text)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  _prefixlen int;
  _net text;
  _ip_num bigint;
  _cidr_num bigint;
  _mask bigint;
  _octets text[];
  _i int;
BEGIN
  IF _ip IS NULL OR _cidr IS NULL THEN RETURN false; END IF;
  -- IPv6: comparacao exata ou prefixo textual simples
  IF position(':' in _ip) > 0 OR position(':' in _cidr) > 0 THEN
    IF position('/' in _cidr) = 0 THEN RETURN lower(_ip) = lower(_cidr); END IF;
    RETURN starts_with(lower(_ip), split_part(lower(_cidr), '/', 1));
  END IF;
  _net := split_part(_cidr, '/', 1);
  _prefixlen := CASE WHEN position('/' in _cidr) > 0 THEN split_part(_cidr, '/', 2)::int ELSE 32 END;
  IF _prefixlen < 0 OR _prefixlen > 32 THEN RETURN false; END IF;

  BEGIN
    _octets := string_to_array(_ip, '.');
    IF array_length(_octets, 1) <> 4 THEN RETURN false; END IF;
    _ip_num := 0;
    FOR _i IN 1..4 LOOP
      IF _octets[_i]::int < 0 OR _octets[_i]::int > 255 THEN RETURN false; END IF;
      _ip_num := _ip_num * 256 + _octets[_i]::int;
    END LOOP;
    _octets := string_to_array(_net, '.');
    IF array_length(_octets, 1) <> 4 THEN RETURN false; END IF;
    _cidr_num := 0;
    FOR _i IN 1..4 LOOP
      IF _octets[_i]::int < 0 OR _octets[_i]::int > 255 THEN RETURN false; END IF;
      _cidr_num := _cidr_num * 256 + _octets[_i]::int;
    END LOOP;
  EXCEPTION WHEN others THEN
    RETURN false;
  END;

  _mask := CASE WHEN _prefixlen = 0 THEN 0 ELSE (4294967295::bigint << (32 - _prefixlen)) & 4294967295 END;
  RETURN (_ip_num & _mask) = (_cidr_num & _mask);
END;
$function$
