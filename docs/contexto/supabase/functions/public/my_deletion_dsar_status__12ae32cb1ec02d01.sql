CREATE OR REPLACE FUNCTION public.my_deletion_dsar_status()
 RETURNS TABLE(request_id uuid, organization_name text, request_type text, status text, criado_em timestamp with time zone, prazo_em timestamp with time zone, atendido_em timestamp with time zone, dias_restantes integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'sem sessao' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    d.id,
    COALESCE(o.name, 'Organizacao')::text AS organization_name,
    d.request_type::text,
    d.status::text,
    d.created_at,
    COALESCE(d.due_at, d.created_at + interval '30 days'),
    d.completed_at,
    GREATEST(
      ceil(extract(epoch FROM (COALESCE(d.due_at, d.created_at + interval '30 days') - now())) / 86400)::integer,
      0
    )
  FROM public.account_deletion_requests a
  CROSS JOIN LATERAL unnest(a.dsar_request_ids) AS pedido(dsar_id)
  JOIN public.data_subject_requests d ON d.id = pedido.dsar_id
  LEFT JOIN public.organizations o ON o.id = d.organization_id
  WHERE a.user_id = _uid
    AND a.status IN ('pending', 'completed')
  ORDER BY d.created_at DESC;
END;
$function$
