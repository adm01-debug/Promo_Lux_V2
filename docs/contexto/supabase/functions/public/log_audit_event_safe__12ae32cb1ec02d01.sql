CREATE OR REPLACE FUNCTION public.log_audit_event_safe()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_segredos constant text[] := array[
    'key_hash', 'password', 'password_hash', 'token', 'secret',
    'access_token', 'refresh_token', 'api_key', 'private_key'
  ];
  v_actor uuid := auth.uid();
  v_action public.audit_action;
  v_old jsonb;
  v_new jsonb;
  v_payload jsonb;
begin
  if TG_OP = 'INSERT' then
    v_action := 'create';
    v_new := to_jsonb(NEW);
  elsif TG_OP = 'UPDATE' then
    v_action := 'update';
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    if v_old = v_new then
      return NEW;
    end if;
  else
    v_action := 'delete';
    v_old := to_jsonb(OLD);
  end if;

  v_payload := coalesce(v_new, v_old);
  v_actor := coalesce(v_actor, (v_payload->>'user_id')::uuid);

  insert into public.audit_logs (
    actor_id, table_name, record_id, action, old_data, new_data, organization_id
  ) values (
    v_actor,
    TG_TABLE_NAME,
    (v_payload->>'id')::uuid,
    v_action,
    case when v_old is null then null else v_old - v_segredos end,
    case when v_new is null then null else v_new - v_segredos end,
    (v_payload->>'organization_id')::uuid
  );

  return case when TG_OP = 'DELETE' then OLD else NEW end;
end;
$function$
