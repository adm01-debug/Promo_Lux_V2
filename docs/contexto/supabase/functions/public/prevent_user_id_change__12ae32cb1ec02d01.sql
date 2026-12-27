CREATE OR REPLACE FUNCTION public.prevent_user_id_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.user_id is distinct from old.user_id
     and not (
       tg_table_name in ('companies', 'campaigns')
       and coalesce(
         current_setting('lux.reatribuicao_org', true) = to_jsonb(old)->>'organization_id',
         false
       )
     )
  then
    raise exception 'Changing user_id is not allowed';
  end if;
  return new;
end;
$function$
