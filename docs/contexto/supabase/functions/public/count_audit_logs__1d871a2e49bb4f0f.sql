CREATE OR REPLACE FUNCTION public.count_audit_logs(_org_id uuid, _from timestamp with time zone DEFAULT NULL::timestamp with time zone, _to timestamp with time zone DEFAULT NULL::timestamp with time zone, _action text DEFAULT NULL::text, _table_name text DEFAULT NULL::text, _actor_id uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _total bigint;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode contar audit log' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO _total
  FROM public.audit_logs a
  WHERE a.organization_id = _org_id
    AND (_from IS NULL OR a.created_at >= _from)
    AND (_to IS NULL OR a.created_at < _to)
    AND (_action IS NULL OR a.action::text = _action)
    AND (_table_name IS NULL OR a.table_name = _table_name)
    AND (_actor_id IS NULL OR a.actor_id = _actor_id);

  RETURN COALESCE(_total, 0);
END;
$function$
