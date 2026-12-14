CREATE OR REPLACE FUNCTION public.audit_stream_passphrase()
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
   where name = 'AUDIT_STREAM_SECRET_KEY'
   limit 1;
  if v is null or length(v) < 16 then
    select decrypted_secret into v
      from vault.decrypted_secrets
     where name = 'SUPABASE_SERVICE_ROLE_KEY'
     limit 1;
  end if;
  if v is null or length(v) < 16 then
    raise exception 'nenhum secret de cifra disponivel no vault (AUDIT_STREAM_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY)'
      using errcode = '55000';
  end if;
  return v;
end;
$function$
