CREATE OR REPLACE FUNCTION public.audit_stream_delete(_stream_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_org uuid;
begin
  PERFORM public.exigir_aal2_admin();
  select organization_id into v_org from public.audit_log_streams where id = _stream_id;
  if v_org is null then
    return;
  end if;
  if not public.has_org_role(v_org, auth.uid(), 'admin'::public.app_role) then
    raise exception 'apenas admin remove stream de auditoria' using errcode = '42501';
  end if;
  delete from public.audit_log_streams where id = _stream_id;
end;
$function$
