CREATE OR REPLACE FUNCTION public.audit_stream_save(_stream_id uuid, _name text, _endpoint_url text, _format text, _auth_header_name text, _auth_value text, _filters_actions text[], _filters_tables text[])
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_org uuid;
  v_url text := btrim(coalesce(_endpoint_url, ''));
  v_name text := btrim(coalesce(_name, ''));
  v_format text := lower(btrim(coalesce(_format, 'ndjson')));
  v_header text := coalesce(nullif(btrim(coalesce(_auth_header_name, '')), ''), 'Authorization');
begin
  PERFORM public.exigir_aal2_admin();
  if v_name = '' then
    raise exception 'nome do stream e obrigatorio' using errcode = '22023';
  end if;
  if v_url !~* '^https?://' then
    raise exception 'endpoint precisa ser uma URL http(s)' using errcode = '22023';
  end if;
  -- http:// so para desenvolvimento local; qualquer destino real exige TLS,
  -- porque o corpo carrega dado de negocio auditado.
  if v_url !~* '^https://' and v_url !~* '^http://(localhost|127\.0\.0\.1)([:/]|$)' then
    raise exception 'endpoint precisa usar https (http apenas para localhost)' using errcode = '22023';
  end if;
  if v_format not in ('ndjson', 'cef', 'json') then
    raise exception 'formato invalido: %', v_format using errcode = '22023';
  end if;

  if _stream_id is null then
    v_org := public.default_org_for_current_user();
    if v_org is null then
      raise exception 'usuario sem organizacao' using errcode = '42501';
    end if;
    if not public.has_org_role(v_org, auth.uid(), 'admin'::public.app_role) then
      raise exception 'apenas admin cria stream de auditoria' using errcode = '42501';
    end if;
    insert into public.audit_log_streams (
      organization_id, name, endpoint_url, format, auth_header_name,
      auth_ciphertext, auth_hint, filters_actions, filters_tables, created_by
    ) values (
      v_org, v_name, v_url, v_format, v_header,
      case when coalesce(btrim(coalesce(_auth_value, '')), '') = '' then null
           else encode(pgp_sym_encrypt(_auth_value, public.audit_stream_passphrase()), 'base64') end,
      case when coalesce(btrim(coalesce(_auth_value, '')), '') = '' then null
           else right(_auth_value, 4) end,
      coalesce(_filters_actions, '{}'::text[]),
      coalesce(_filters_tables, '{}'::text[]),
      auth.uid()
    )
    returning id into _stream_id;
    return _stream_id;
  end if;

  select organization_id into v_org
    from public.audit_log_streams
   where id = _stream_id;
  if v_org is null then
    raise exception 'stream inexistente' using errcode = 'P0002';
  end if;
  if not public.has_org_role(v_org, auth.uid(), 'admin'::public.app_role) then
    raise exception 'apenas admin altera stream de auditoria' using errcode = '42501';
  end if;

  update public.audit_log_streams set
    name = v_name,
    endpoint_url = v_url,
    format = v_format,
    auth_header_name = v_header,
    auth_ciphertext = case
      when coalesce(btrim(coalesce(_auth_value, '')), '') = '' then auth_ciphertext
      else encode(pgp_sym_encrypt(_auth_value, public.audit_stream_passphrase()), 'base64')
    end,
    auth_hint = case
      when coalesce(btrim(coalesce(_auth_value, '')), '') = '' then auth_hint
      else right(_auth_value, 4)
    end,
    filters_actions = coalesce(_filters_actions, '{}'::text[]),
    filters_tables = coalesce(_filters_tables, '{}'::text[]),
    updated_at = now()
  where id = _stream_id;

  return _stream_id;
end;
$function$
