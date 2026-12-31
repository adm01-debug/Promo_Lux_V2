CREATE OR REPLACE FUNCTION public.message_channel_save(_channel_id uuid, _channel text, _name text, _account_ref text, _from_number text, _secret text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_org uuid;
  v_id uuid;
begin
  PERFORM public.exigir_aal2_admin();
  if _channel not in ('whatsapp', 'sms') then
    raise exception 'canal invalido: %', _channel using errcode = '22023';
  end if;
  if coalesce(btrim(_name), '') = '' or coalesce(btrim(_account_ref), '') = '' then
    raise exception 'nome e identificador da conta sao obrigatorios' using errcode = '22023';
  end if;

  if _channel_id is null then
    v_org := public.default_org_for_current_user();
    if v_org is null then
      raise exception 'usuario sem organizacao' using errcode = '42501';
    end if;
    if not public.has_org_role(v_org, auth.uid(), 'manager'::public.app_role) then
      raise exception 'apenas manager/admin cadastra canal' using errcode = '42501';
    end if;
    if coalesce(btrim(_secret), '') = '' then
      raise exception 'token do provedor e obrigatorio na criacao' using errcode = '22023';
    end if;
    insert into public.message_channels (
      organization_id, channel, name, account_ref, from_number,
      secret_ciphertext, secret_hint, created_by
    ) values (
      v_org, _channel, btrim(_name), btrim(_account_ref), nullif(btrim(coalesce(_from_number, '')), ''),
      encode(pgp_sym_encrypt(_secret, [REDACTED])), 'base64'),
      right(_secret, 4), auth.uid()
    )
    returning id into v_id;
    return v_id;
  end if;

  select organization_id into v_org
    from public.message_channels
   where id = _channel_id and deleted_at is null;
  if v_org is null then
    raise exception 'canal inexistente' using errcode = 'P0002';
  end if;
  if not public.has_org_role(v_org, auth.uid(), 'manager'::public.app_role) then
    raise exception 'apenas manager/admin altera canal' using errcode = '42501';
  end if;

  update public.message_channels set
    channel = _channel,
    name = btrim(_name),
    account_ref = btrim(_account_ref),
    from_number = nullif(btrim(coalesce(_from_number, '')), ''),
    secret_ciphertext = case
      when coalesce(btrim(_secret), '') = '' then secret_ciphertext
      else encode(pgp_sym_encrypt(_secret, [REDACTED])), 'base64')
    end,
    secret_hint = case
      when coalesce(btrim(_secret), '') = '' then secret_hint
      else right(_secret, 4)
    end
  where id = _channel_id;
  return _channel_id;
end;
$function$
