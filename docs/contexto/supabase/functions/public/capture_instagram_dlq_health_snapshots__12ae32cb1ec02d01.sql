CREATE OR REPLACE FUNCTION public.capture_instagram_dlq_health_snapshots()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  -- service_role (auth.uid() NULL) passa; caso contrario exige papel admin.
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Acesso negado: requer papel de administrador';
  END IF;

  INSERT INTO public.dlq_health_snapshots (
    organization_id, queue_kind, total_items, pending_items, replayed_items, oldest_pending_age_secs
  )
  SELECT
    d.organization_id,
    'instagram'::text,
    count(*)::bigint,
    count(*)::bigint,
    0::bigint,
    COALESCE(EXTRACT(EPOCH FROM (now() - min(d.first_seen_at))), 0)::numeric
  FROM public.instagram_scrape_dead_letter d
  JOIN public.organizations o ON o.id = d.organization_id
  GROUP BY d.organization_id;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$
