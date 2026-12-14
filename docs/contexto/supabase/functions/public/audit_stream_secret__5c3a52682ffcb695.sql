CREATE OR REPLACE FUNCTION public.audit_stream_secret(_stream_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_cifra text;
begin
  if not public.audit_stream_is_service() then
    raise exception 'segredo do stream e exclusivo de service_role' using errcode = '42501';
  end if;
  select auth_ciphertext into v_cifra
    from public.audit_log_streams
   where id = _stream_id;
  if v_cifra is null or v_cifra = '' then
    return null;
  end if;
  return pgp_sym_decrypt(decode(v_cifra, 'base64'), public.audit_stream_passphrase());
end;
$function$
