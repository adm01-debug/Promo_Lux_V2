CREATE OR REPLACE FUNCTION public.exige_empresa()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  raise exception 'registro sem empresa em %', tg_table_name
    using errcode = 'not_null_violation', column = 'organization_id';
end
$function$
