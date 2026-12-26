-- Volta da E149 (migration 20261226040000). NAO roda sozinho: se precisar, vira
-- migration nova em supabase/migrations/, com aprovacao do dono.
-- Publique antes o front anterior (a tela passa a pedir `_incluir_internos`).

DROP TRIGGER IF EXISTS guard_api_key_interna ON public.api_keys;
DROP TRIGGER IF EXISTS marcar_log_de_chave_interna ON public.api_request_logs;
DROP FUNCTION IF EXISTS public.guard_api_key_interna();
DROP FUNCTION IF EXISTS public.marcar_log_de_chave_interna();
DROP FUNCTION IF EXISTS public.api_latency_stats(integer, integer, boolean);
DROP FUNCTION IF EXISTS public.api_latency_trend(integer, integer, boolean);

CREATE OR REPLACE FUNCTION public.api_latency_stats(_hours integer DEFAULT 24, _limit integer DEFAULT 20)
RETURNS TABLE(
  path text,
  requests bigint,
  errors bigint,
  error_rate numeric,
  p50_ms numeric,
  p95_ms numeric,
  p99_ms numeric,
  max_ms integer,
  avg_ms numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT
    l.path,
    count(*)::bigint AS requests,
    count(*) FILTER (WHERE l.status_code >= 500)::bigint AS errors,
    ROUND(100.0 * count(*) FILTER (WHERE l.status_code >= 500) / NULLIF(count(*), 0), 2) AS error_rate,
    ROUND(percentile_cont(0.50) WITHIN GROUP (ORDER BY l.duration_ms)::numeric, 1) AS p50_ms,
    ROUND(percentile_cont(0.95) WITHIN GROUP (ORDER BY l.duration_ms)::numeric, 1) AS p95_ms,
    ROUND(percentile_cont(0.99) WITHIN GROUP (ORDER BY l.duration_ms)::numeric, 1) AS p99_ms,
    max(l.duration_ms) AS max_ms,
    ROUND(avg(l.duration_ms)::numeric, 1) AS avg_ms
  FROM public.api_request_logs l
  WHERE auth.uid() IS NOT NULL
    AND l.organization_id IS NOT NULL
    AND public.is_org_member(l.organization_id, auth.uid())
    AND l.duration_ms IS NOT NULL
    AND l.created_at >= now() - make_interval(hours => GREATEST(_hours, 1))
  GROUP BY l.path
  ORDER BY p95_ms DESC NULLS LAST
  LIMIT GREATEST(LEAST(_limit, 100), 1);
$function$;

REVOKE ALL ON FUNCTION public.api_latency_stats(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.api_latency_stats(integer, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.api_latency_trend(_hours integer DEFAULT 24, _bucket_minutes integer DEFAULT 60)
RETURNS TABLE(
  bucket timestamp with time zone,
  requests bigint,
  errors bigint,
  error_rate numeric,
  p50_ms numeric,
  p95_ms numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH win AS (
    SELECT GREATEST(_hours, 1) AS h,
           GREATEST(LEAST(_bucket_minutes, 1440), 5) AS bm
  ),
  logs AS (
    SELECT
      to_timestamp(
        floor(extract(epoch FROM l.created_at) / (w.bm * 60)) * (w.bm * 60)
      ) AS bucket,
      l.duration_ms,
      l.status_code
    FROM public.api_request_logs l, win w
    WHERE l.created_at >= now() - make_interval(hours => w.h)
      AND l.organization_id IS NOT NULL
      AND public.is_org_member(l.organization_id, auth.uid())
  )
  SELECT
    logs.bucket,
    count(*)::bigint AS requests,
    count(*) FILTER (WHERE logs.status_code >= 500)::bigint AS errors,
    ROUND(100.0 * count(*) FILTER (WHERE logs.status_code >= 500) / NULLIF(count(*), 0), 2) AS error_rate,
    ROUND(percentile_cont(0.5) WITHIN GROUP (ORDER BY logs.duration_ms)::numeric, 0) AS p50_ms,
    ROUND(percentile_cont(0.95) WITHIN GROUP (ORDER BY logs.duration_ms)::numeric, 0) AS p95_ms
  FROM logs
  WHERE auth.uid() IS NOT NULL
  GROUP BY logs.bucket
  ORDER BY logs.bucket ASC;
$function$;

REVOKE ALL ON FUNCTION public.api_latency_trend(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.api_latency_trend(integer, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.authenticate_api_key(
  _key_hash TEXT,
  _limit INTEGER DEFAULT NULL
) RETURNS TABLE(
  key_id UUID,
  user_id UUID,
  scopes TEXT[],
  prefix TEXT,
  organization_id UUID,
  allowed BOOLEAN,
  current_count INTEGER,
  reset_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key RECORD;
  v_window TIMESTAMPTZ := date_trunc('hour', now());
  v_org_count INTEGER;
  v_limit INTEGER;
BEGIN
  SELECT k.id, k.user_id, k.scopes, k.prefix, k.organization_id
    INTO v_key
    FROM public.api_keys k
   WHERE k.key_hash = _key_hash
     AND k.active = true
     AND (k.expires_at IS NULL OR k.expires_at > now())
   LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  UPDATE public.api_keys SET last_used_at = now() WHERE id = v_key.id;

  -- Contador por chave: historico/telemetria.
  INSERT INTO public.api_rate_limits (api_key_id, window_start, count)
  VALUES (v_key.id, v_window, 1)
  ON CONFLICT (api_key_id, window_start)
  DO UPDATE SET count = public.api_rate_limits.count + 1, updated_at = now();

  -- Contador que decide liberacao: a conta inteira, somando todas as chaves.
  INSERT INTO public.api_org_rate_limits (organization_id, window_start, count)
  VALUES (v_key.organization_id, v_window, 1)
  ON CONFLICT ON CONSTRAINT api_org_rate_limits_window_key
  DO UPDATE SET count = public.api_org_rate_limits.count + 1, updated_at = now()
  RETURNING count INTO v_org_count;

  v_limit := COALESCE(_limit, public.api_org_quota(v_key.organization_id), 600);

  RETURN QUERY SELECT
    v_key.id,
    v_key.user_id,
    v_key.scopes,
    v_key.prefix,
    v_key.organization_id,
    (v_org_count <= v_limit)::boolean,
    v_org_count,
    (v_window + interval '1 hour');
END;
$$;

ALTER TABLE public.api_request_logs DROP COLUMN IF EXISTS interna;
ALTER TABLE public.api_keys DROP COLUMN IF EXISTS interna;
