CREATE OR REPLACE FUNCTION public.audit_stream_fetch(_stream_id uuid, _limit integer DEFAULT 500)
 RETURNS TABLE(id uuid, organization_id uuid, actor_id uuid, action text, table_name text, record_id uuid, old_data jsonb, new_data jsonb, metadata jsonb, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_stream public.audit_log_streams;
  v_lim int := least(greatest(coalesce(_limit, 500), 1), 2000);
begin
  if not public.audit_stream_is_service() then
    raise exception 'stream de auditoria e exclusivo de service_role' using errcode = '42501';
  end if;

  select * into v_stream from public.audit_log_streams where id = _stream_id;
  if v_stream.id is null then
    raise exception 'stream inexistente' using errcode = 'P0002';
  end if;

  return query
  select a.id,
         a.organization_id,
         a.actor_id,
         a.action::text,
         a.table_name,
         a.record_id,
         public.pii_redact_jsonb(a.organization_id, a.old_data) as old_data,
         public.pii_redact_jsonb(a.organization_id, a.new_data) as new_data,
         public.pii_redact_jsonb(a.organization_id, a.metadata) as metadata,
         a.created_at
    from public.audit_logs a
   where a.organization_id = v_stream.organization_id
     and (cardinality(v_stream.filters_actions) = 0 or a.action::text = any(v_stream.filters_actions))
     and (cardinality(v_stream.filters_tables) = 0 or a.table_name = any(v_stream.filters_tables))
     and (
       v_stream.cursor_created_at is null
       or a.created_at > v_stream.cursor_created_at
       or (a.created_at = v_stream.cursor_created_at and (v_stream.cursor_id is null or a.id > v_stream.cursor_id))
     )
   order by a.created_at asc, a.id asc
   limit v_lim;
end;
$function$
