CREATE OR REPLACE FUNCTION public.list_dsar_requests(_org_id uuid)
 RETURNS TABLE(id uuid, request_type text, subject_email text, subject_name text, status text, requested_at timestamp with time zone, due_at timestamp with time zone, completed_at timestamp with time zone, days_remaining integer, is_overdue boolean, legal_basis text, notes text, result_summary jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode listar pedidos de titular' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT r.id, r.request_type, r.subject_email, r.subject_name, r.status,
         r.requested_at, r.due_at, r.completed_at,
         GREATEST(ceil(extract(epoch FROM (r.due_at - now())) / 86400)::int, 0) AS days_remaining,
         (r.status <> 'completed' AND r.due_at < now()) AS is_overdue,
         r.legal_basis, r.notes, r.result_summary
  FROM public.data_subject_requests r
  WHERE r.organization_id = _org_id
  ORDER BY (r.status <> 'completed' AND r.due_at < now()) DESC, r.due_at ASC;
END;
$function$
