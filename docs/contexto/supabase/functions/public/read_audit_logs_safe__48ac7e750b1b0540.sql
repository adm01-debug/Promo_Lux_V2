CREATE OR REPLACE FUNCTION public.read_audit_logs_safe(_org_id uuid, _limit integer DEFAULT 25, _offset integer DEFAULT 0, _action text DEFAULT NULL::text, _tables text[] DEFAULT NULL::text[], _from timestamp with time zone DEFAULT NULL::timestamp with time zone, _to timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(id uuid, organization_id uuid, actor_id uuid, action text, table_name text, record_id uuid, old_data jsonb, new_data jsonb, metadata jsonb, trace_id uuid, created_at timestamp with time zone, total_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _lim int := LEAST(GREATEST(COALESCE(_limit, 25), 1), 500);
  _off int := GREATEST(COALESCE(_offset, 0), 0);
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode ler audit log mascarado' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH filtrado AS (
    SELECT a.id, a.organization_id, a.actor_id, a.action, a.table_name, a.record_id,
           a.old_data, a.new_data, a.metadata, a.trace_id, a.created_at
    FROM public.audit_logs a
    WHERE a.organization_id = _org_id
      AND (_action IS NULL OR a.action::text = _action)
      AND (_tables IS NULL OR a.table_name = ANY (_tables))
      AND (_from IS NULL OR a.created_at >= _from)
      AND (_to IS NULL OR a.created_at <= _to)
  ), total AS (
    SELECT count(*) AS n FROM filtrado
  )
  SELECT f.id,
         f.organization_id,
         f.actor_id,
         f.action::text,
         f.table_name,
         f.record_id,
         public.pii_redact_jsonb(_org_id, f.old_data) AS old_data,
         public.pii_redact_jsonb(_org_id, f.new_data) AS new_data,
         public.pii_redact_jsonb(_org_id, f.metadata) AS metadata,
         f.trace_id,
         f.created_at,
         t.n AS total_count
  FROM filtrado f
  CROSS JOIN total t
  ORDER BY f.created_at DESC, f.id DESC
  OFFSET _off
  LIMIT _lim;
END;
$function$
