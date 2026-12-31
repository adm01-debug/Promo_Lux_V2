CREATE OR REPLACE FUNCTION public.registrar_exportacao(_org_id uuid, _tela text, _linhas integer DEFAULT NULL::integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not public.is_org_member(_org_id, v_actor) then
    raise exception 'sem acesso a esta empresa' using errcode = '42501';
  end if;

  insert into public.audit_logs
    (actor_id, table_name, record_id, action, organization_id, metadata)
  values
    (v_actor, 'exportacao_csv', _org_id, 'execute', _org_id,
     jsonb_build_object(
       'tipo', 'exportacao_csv',
       'tela', left(coalesce(_tela, ''), 120),
       'linhas', case when _linhas >= 0 then _linhas end
     ));
end
$function$
