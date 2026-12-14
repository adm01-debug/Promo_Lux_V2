CREATE OR REPLACE FUNCTION public.audit_stream_commit(_stream_id uuid, _status text, _row_count integer, _http_status integer, _error text, _duration_ms integer, _window_from timestamp with time zone, _window_to timestamp with time zone, _last_created_at timestamp with time zone, _last_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_stream public.audit_log_streams;
  v_id uuid;
begin
  if not public.audit_stream_is_service() then
    raise exception 'stream de auditoria e exclusivo de service_role' using errcode = '42501';
  end if;
  if _status not in ('sent', 'failed', 'empty', 'blocked') then
    raise exception 'status invalido: %', _status using errcode = '22023';
  end if;

  select * into v_stream from public.audit_log_streams where id = _stream_id;
  if v_stream.id is null then
    raise exception 'stream inexistente' using errcode = 'P0002';
  end if;

  insert into public.audit_log_stream_deliveries (
    stream_id, organization_id, status, row_count, http_status, error, duration_ms,
    window_from, window_to
  ) values (
    _stream_id, v_stream.organization_id, _status, coalesce(_row_count, 0),
    _http_status, nullif(btrim(coalesce(_error, '')), ''), _duration_ms,
    _window_from, _window_to
  )
  returning id into v_id;

  -- O cursor so avanca quando a entrega foi confirmada. Falha ou bloqueio
  -- mantem o cursor parado: o proximo ciclo reenvia exatamente a mesma janela.
  if _status in ('sent', 'empty') and _last_created_at is not null then
    update public.audit_log_streams set
      cursor_created_at = _last_created_at,
      cursor_id = _last_id,
      last_delivered_at = case when _status = 'sent' then now() else last_delivered_at end,
      failure_count = case when _status = 'sent' then 0 else failure_count end,
      updated_at = now()
    where id = _stream_id;
  elsif _status in ('failed', 'blocked') then
    update public.audit_log_streams set
      failure_count = failure_count + 1,
      updated_at = now()
    where id = _stream_id;
  end if;

  return v_id;
end;
$function$
