CREATE OR REPLACE FUNCTION public.message_channel_secret(_channel_id uuid)
 RETURNS TABLE(id uuid, organization_id uuid, channel text, name text, account_ref text, from_number text, is_active boolean, secret_plain text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_org uuid;
  v_role text;
begin
  v_role := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  );

  select mc.organization_id into v_org
    from public.message_channels mc
   where mc.id = _channel_id and mc.deleted_at is null;
  if v_org is null then
    return;
  end if;

  if coalesce(v_role, '') <> 'service_role'
     and not public.has_org_role(v_org, auth.uid(), 'manager'::public.app_role) then
    raise exception 'sem permissao para usar a credencial deste canal' using errcode = '42501';
  end if;

  return query
    select mc.id, mc.organization_id, mc.channel, mc.name, mc.account_ref,
           mc.from_number, mc.is_active,
           pgp_sym_decrypt(decode(mc.secret_ciphertext, 'base64'), public.message_channel_passphrase())
      from public.message_channels mc
     where mc.id = _channel_id and mc.deleted_at is null;
end;
$function$
