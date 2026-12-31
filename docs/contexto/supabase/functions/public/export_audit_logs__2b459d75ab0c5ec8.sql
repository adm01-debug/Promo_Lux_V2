CREATE OR REPLACE FUNCTION public.export_audit_logs(_org_id uuid, _from timestamp with time zone DEFAULT NULL::timestamp with time zone, _to timestamp with time zone DEFAULT NULL::timestamp with time zone, _action text DEFAULT NULL::text, _table_name text DEFAULT NULL::text, _actor_id uuid DEFAULT NULL::uuid, _after_created_at timestamp with time zone DEFAULT NULL::timestamp with time zone, _after_id uuid DEFAULT NULL::uuid, _limit integer DEFAULT 1000)
 RETURNS TABLE(id uuid, organization_id uuid, actor_id uuid, action text, table_name text, record_id uuid, old_data jsonb, new_data jsonb, metadata jsonb, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _lim int := LEAST(GREATEST(COALESCE(_limit, 1000), 1), 5000);
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode exportar audit log' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT a.id,
         a.organization_id,
         a.actor_id,
         a.action::text,
         a.table_name,
         a.record_id,
         public.pii_redact_jsonb(_org_id, a.old_data) AS old_data,
         public.pii_redact_jsonb(_org_id, a.new_data) AS new_data,
         public.pii_redact_jsonb(_org_id, a.metadata) AS metadata,
         a.created_at
  FROM public.audit_logs a
  WHERE a.organization_id = _org_id
    AND (_from IS NULL OR a.created_at >= _from)
    AND (_to IS NULL OR a.created_at < _to)
    AND (_action IS NULL OR a.action::text = _action)
    AND (_table_name IS NULL OR a.table_name = _table_name)
    AND (_actor_id IS NULL OR a.actor_id = _actor_id)
    -- cursor: (created_at, id) estritamente posterior ao ultimo item exportado
    AND (
      _after_created_at IS NULL
      OR a.created_at > _after_created_at
      OR (a.created_at = _after_created_at AND (_after_id IS NULL OR a.id > _after_id))
    )
  ORDER BY a.created_at ASC, a.id ASC
  LIMIT _lim;
END;
$function$
