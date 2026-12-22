CREATE OR REPLACE FUNCTION public.normal_two_sided_p(_z double precision)
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT CASE
    WHEN _z IS NULL THEN NULL
    WHEN abs(_z) = 0 THEN 1::numeric
    ELSE ROUND(
      LEAST(GREATEST(
        power(
          1
          + 0.196854  * abs(_z)
          + 0.115194  * power(abs(_z), 2)
          + 0.000344  * power(abs(_z), 3)
          + 0.019527  * power(abs(_z), 4),
          -4
        ),
        0::float8
      ), 1::float8)::numeric,
      6
    )
  END;
$function$
