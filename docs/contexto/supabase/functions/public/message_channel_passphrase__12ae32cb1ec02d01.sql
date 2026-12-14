CREATE OR REPLACE FUNCTION public.message_channel_passphrase()
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'vault'
AS $function$
declare
  v text;
begin
  select decrypted_secret into v
    from vault.decrypted_secrets
   where name = 'MESSAGE_SECRET_KEY'
   limit 1;
  if v is null or length(v) < 16 then
    raise exception 'secret MESSAGE_SECRET_KEY ausente ou curto no vault'
      using errcode = '55000';
  end if;
  return v;
end;
$function$
