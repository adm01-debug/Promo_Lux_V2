CREATE OR REPLACE FUNCTION public.public_api_event_stream_espelhar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.public_api_event_stream
    (audit_id, organization_id, actor_id, table_name, action, record_id, new_data, metadata, created_at)
  VALUES (NEW.id, NEW.organization_id, NEW.actor_id, NEW.table_name, NEW.action::TEXT,
          NEW.record_id, NEW.new_data, NEW.metadata, NEW.created_at)
  ON CONFLICT (audit_id) DO NOTHING;
  RETURN NEW;
END;
$function$
