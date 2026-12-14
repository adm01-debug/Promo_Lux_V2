CREATE OR REPLACE FUNCTION public.audit_stream_set_active(_stream_id uuid, _active boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_org uuid;
begin
  select organization_id into v_org from public.audit_log_streams where id = _stream_id;
  if v_org is null then
    raise exception 'stream inexistente' using errcode = 'P0002';
  end if;
  if not public.has_org_role(v_org, auth.uid(), 'admin'::public.app_role) then
    raise exception 'apenas admin altera stream de auditoria' using errcode = '42501';
  end if;
  update public.audit_log_streams
     set is_active = coalesce(_active, false), updated_at = now()
   where id = _stream_id;
end;
$function$
