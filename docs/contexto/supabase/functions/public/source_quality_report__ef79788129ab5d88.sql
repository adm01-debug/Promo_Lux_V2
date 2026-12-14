CREATE OR REPLACE FUNCTION public.source_quality_report(p_start timestamp with time zone, p_end timestamp with time zone, p_bucket text DEFAULT 'day'::text, p_queue text DEFAULT NULL::text)
 RETURNS TABLE(bucket_start timestamp with time zone, queue text, source text, total bigint, with_email bigint, email_rate numeric, br_count bigint, br_rate numeric, suppressed bigint, suppression_rate numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  WITH base AS (
    SELECT
      date_trunc(
        CASE lower(coalesce(p_bucket, 'day'))
          WHEN 'hour' THEN 'hour'
          WHEN 'week' THEN 'week'
          WHEN 'month' THEN 'month'
          ELSE 'day'
        END,
        c.created_at
      ) AS bucket_start,
      coalesce(nullif(trim(c.department_pt), ''), 'Sem fila') AS queue,
      lower(coalesce(nullif(trim(c.contact_source), ''), 'lusha')) AS source,
      (c.email IS NOT NULL AND c.email <> '') AS has_confirmed_email,
      (
        coalesce(c.phone_formatted, '') LIKE '+55%'
        OR coalesce(c.company_email_domain, '') ILIKE '%.br'
        OR coalesce(c.company_locations::text, '') ~* '(brasil|brazil|, br\y)'
      ) AS is_br,
      (
        c.email IS NOT NULL AND c.email <> '' AND EXISTS (
          SELECT 1 FROM public.email_suppressions s
          WHERE lower(s.email) = lower(c.email)
            AND s.organization_id = c.organization_id
            -- Descadastro na lixeira nao conta como ativo: sem este filtro o
            -- relatorio de qualidade mostrava e-mail suprimido para uma
            -- supressao que foi excluida de proposito.
            AND s.deleted_at IS NULL
        )
      ) AS is_suppressed
    FROM public.lusha_contacts c
    WHERE c.created_at >= p_start
      AND c.created_at < p_end
      AND (p_queue IS NULL OR coalesce(nullif(trim(c.department_pt), ''), 'Sem fila') = p_queue)
  )
  SELECT
    b.bucket_start,
    b.queue,
    b.source,
    count(*)::bigint AS total,
    count(*) FILTER (WHERE b.has_confirmed_email)::bigint AS with_email,
    round(100.0 * count(*) FILTER (WHERE b.has_confirmed_email) / nullif(count(*), 0), 2) AS email_rate,
    count(*) FILTER (WHERE b.is_br)::bigint AS br_count,
    round(100.0 * count(*) FILTER (WHERE b.is_br) / nullif(count(*), 0), 2) AS br_rate,
    count(*) FILTER (WHERE b.is_suppressed)::bigint AS suppressed,
    round(100.0 * count(*) FILTER (WHERE b.is_suppressed) / nullif(count(*) FILTER (WHERE b.has_confirmed_email), 0), 2) AS suppression_rate
  FROM base b
  GROUP BY b.bucket_start, b.queue, b.source
  ORDER BY b.bucket_start DESC, b.queue ASC, b.source ASC
$function$
