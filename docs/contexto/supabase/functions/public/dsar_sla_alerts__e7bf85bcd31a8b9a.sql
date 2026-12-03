CREATE OR REPLACE FUNCTION public.dsar_sla_alerts(_org_id uuid, _within_days integer DEFAULT 7)
 RETURNS TABLE(id uuid, request_type text, subject_email text, due_at timestamp with time zone, days_remaining integer, is_overdue boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode consultar SLA de pedidos' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT r.id, r.request_type, r.subject_email, r.due_at,
         GREATEST(ceil(extract(epoch FROM (r.due_at - now())) / 86400)::int, 0),
         (r.due_at < now())
  FROM public.data_subject_requests r
  WHERE r.organization_id = _org_id
    AND r.status IN ('pending', 'processing')
    AND r.due_at <= now() + make_interval(days => GREATEST(_within_days, 0))
  ORDER BY r.due_at ASC;
END;
$function$
