CREATE OR REPLACE FUNCTION public.capture_dlq_health_snapshots()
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
    organization_id, queue_kind, total_items, pending_items,
    replayed_items, oldest_pending_age_secs
  )
  WITH filas AS (
    SELECT 'scrape'::text AS kind, d.organization_id, d.replayed_at, d.failed_at
    FROM public.scrape_dead_letter d
    UNION ALL
    SELECT 'web', w.organization_id, w.replayed_at, w.failed_at
    FROM public.web_scrape_dead_letter w
    UNION ALL
    -- A DLQ do Instagram nao tem replayed_at/failed_at: usa first_seen_at como
    -- referencia de idade e conta tudo como pendente (a tabela so guarda o que
    -- ainda nao foi resolvido; o resolvido vai para instagram_scrape_results).
    SELECT 'instagram', i.organization_id, NULL::timestamptz, i.first_seen_at
    FROM public.instagram_scrape_dead_letter i
  ), agregado AS (
    SELECT
      f.kind,
      f.organization_id,
      count(*)::bigint AS total_items,
      count(*) FILTER (WHERE f.replayed_at IS NULL)::bigint AS pending_items,
      count(*) FILTER (WHERE f.replayed_at IS NOT NULL)::bigint AS replayed_items,
      COALESCE(
        EXTRACT(EPOCH FROM (
          now() - min(f.failed_at) FILTER (WHERE f.replayed_at IS NULL)
        )),
        0
      )::numeric AS oldest_pending_age_secs
    FROM filas f
    GROUP BY f.kind, f.organization_id
  )
  SELECT
    a.organization_id,
    a.kind,
    a.total_items,
    a.pending_items,
    a.replayed_items,
    a.oldest_pending_age_secs
  FROM agregado a
  JOIN public.organizations o ON o.id = a.organization_id;

  -- Grava o zero explicito: toda organizacao recebe uma linha por fila,
  -- mesmo sem nenhum item morto, para que a serie temporal nao tenha buracos.
  INSERT INTO public.dlq_health_snapshots (
    organization_id, queue_kind, total_items, pending_items,
    replayed_items, oldest_pending_age_secs
  )
  SELECT o.id, k.kind, 0, 0, 0, 0
  FROM public.organizations o
  CROSS JOIN (VALUES ('scrape'), ('web'), ('instagram')) AS k(kind)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.dlq_health_snapshots s
    WHERE s.organization_id = o.id
      AND s.queue_kind = k.kind
      AND s.captured_at >= now() - interval '1 second'
  );

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$
