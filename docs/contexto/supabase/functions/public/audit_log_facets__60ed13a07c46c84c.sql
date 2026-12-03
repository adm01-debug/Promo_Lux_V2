CREATE OR REPLACE FUNCTION public.audit_log_facets(_org_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _actions text[];
  _tables text[];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode listar facets' USING ERRCODE = '42501';
  END IF;

  SELECT array_agg(DISTINCT a.action::text ORDER BY a.action::text) INTO _actions
  FROM public.audit_logs a WHERE a.organization_id = _org_id;

  SELECT array_agg(DISTINCT a.table_name ORDER BY a.table_name) INTO _tables
  FROM public.audit_logs a WHERE a.organization_id = _org_id;

  RETURN jsonb_build_object(
    'actions', COALESCE(to_jsonb(_actions), '[]'::jsonb),
    'tables', COALESCE(to_jsonb(_tables), '[]'::jsonb)
  );
END;
$function$
