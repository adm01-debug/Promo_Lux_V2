CREATE OR REPLACE FUNCTION public.public_api_url_publica(_url text)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_host TEXT;
  v_ip   INET;
BEGIN
  IF _url IS NULL OR length(_url) > 2048 OR _url !~* '^https?://' THEN
    RETURN false;
  END IF;
  -- IPv6 literal vem entre colchetes e o ":" interno nao separa porta.
  v_host := lower(split_part(regexp_replace(_url, '^[a-zA-Z]+://', ''), '/', 1));
  IF left(v_host, 1) = '[' THEN
    v_host := left(v_host, position(']' in v_host));
  ELSE
    v_host := split_part(v_host, ':', 1);
  END IF;

  IF v_host = '' OR v_host ~ '\.(local|internal|localdomain)$' OR v_host IN ('localhost', '[::1]') THEN
    RETURN false;
  END IF;

  -- `::1` sem colchetes e a forma devolvida pelo cast.
  BEGIN
    v_ip := btrim(v_host, '[]')::INET;
  EXCEPTION WHEN OTHERS THEN
    RETURN true;  -- nome de dominio: resolucao fica com o provedor
  END;
  RETURN NOT (
    v_ip <<= '10.0.0.0/8'::INET OR v_ip <<= '172.16.0.0/12'::INET OR
    v_ip <<= '192.168.0.0/16'::INET OR v_ip <<= '127.0.0.0/8'::INET OR
    v_ip <<= '169.254.0.0/16'::INET OR v_ip <<= '100.64.0.0/10'::INET OR
    v_ip <<= '0.0.0.0/8'::INET OR v_ip <<= '::1/128'::INET OR
    v_ip <<= 'fc00::/7'::INET OR v_ip <<= 'fe80::/10'::INET
  );
END;
$function$
