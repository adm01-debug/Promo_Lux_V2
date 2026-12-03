CREATE OR REPLACE FUNCTION public.pii_regex(_category text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE _category
    WHEN 'email' THEN '[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})'
    WHEN 'cpf' THEN '\m\d{3}\.\d{3}\.\d{3}-\d{2}\M'
    WHEN 'cnpj' THEN '\m\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}\M'
    WHEN 'phone' THEN '(?<![0-9])\+?(?:55[ -]?)?\(?\d{2}\)?[ -]?9?\d{4}[ -]?\d{4}(?![0-9])'
    WHEN 'credit_card' THEN '\m(?:\d{4}[ -]?){3}\d{4}\M'
    WHEN 'secret' THEN '\m(?:sk|pk|rk|ghp|gho|ghs|ghu|xox[abprs]|eyJ)[A-Za-z0-9_\-\.]{12,}\M'
    ELSE NULL
  END
$function$
