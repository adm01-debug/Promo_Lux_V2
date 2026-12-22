CREATE OR REPLACE FUNCTION public.mascarar_contato_lusha(_valor text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT CASE
    WHEN _valor IS NULL OR _valor = '' THEN NULL
    WHEN position('@' in _valor) > 1 THEN
      left(_valor, 1) || repeat('*', greatest(position('@' in _valor) - 2, 1)) || substring(_valor from position('@' in _valor))
    ELSE
      repeat('*', greatest(length(_valor) - 4, 0)) || right(_valor, 4)
  END
$function$
