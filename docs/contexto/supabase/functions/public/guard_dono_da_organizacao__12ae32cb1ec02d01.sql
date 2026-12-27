CREATE OR REPLACE FUNCTION public.guard_dono_da_organizacao()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if current_user in ('anon', 'authenticated') then
    raise exception 'o dono da organizacao so muda pela rotina transferir_propriedade'
      using errcode = '42501';
  end if;
  return new;
end;
$function$
