-- =============================================================================
-- E149 / A-057: separar o trafego de teste do uso real da API publica
-- =============================================================================
-- Os crons `public-api-smoke-15min` e `public-api-warmup-15min` chamam a API com
-- a chave `PUBLIC_API_SMOKE_KEY` (32 chamadas por hora). Elas entravam no painel
-- de latencia e na cota por hora da organizacao como se fossem de cliente.
--
--   1. `api_keys.interna` marca a chave de teste; so o servidor altera a marca.
--   2. `api_request_logs.interna` recebe a marca na gravacao (gatilho).
--   3. `api_latency_stats` / `api_latency_trend`: parametro `_incluir_internos`,
--      padrao false (so clientes).
--   4. `authenticate_api_key`: chave interna nao soma na cota da organizacao.
--
-- `capture_api_latency_snapshots` e os alertas NAO mudam: continuam vendo o
-- smoke, que e a sonda que detecta a API fora do ar.
-- =============================================================================

ALTER TABLE public.api_keys
  ADD COLUMN IF NOT EXISTS interna boolean NOT NULL DEFAULT false;
ALTER TABLE public.api_request_logs
  ADD COLUMN IF NOT EXISTS interna boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.api_keys.interna IS
  'Chave de teste do proprio sistema: fora do consumo mostrado e da cota da organizacao.';
COMMENT ON COLUMN public.api_request_logs.interna IS
  'Chamada feita por chave interna (copiado de api_keys.interna na gravacao).';

-- Chave interna fica fora da cota: o cliente nao pode marcar a propria chave nem
-- trocar o segredo de uma chave interna (a policy deixa o admin atualizar a linha).
CREATE OR REPLACE FUNCTION public.guard_api_key_interna()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.interna THEN
        RAISE EXCEPTION 'chave interna so pode ser marcada pelo servidor' USING ERRCODE = '42501';
      END IF;
    ELSIF NEW.interna IS DISTINCT FROM OLD.interna
       OR (OLD.interna AND NEW.key_hash IS DISTINCT FROM OLD.key_hash) THEN
      RAISE EXCEPTION 'chave interna so pode ser alterada pelo servidor' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.guard_api_key_interna() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_api_key_interna ON public.api_keys;
CREATE TRIGGER guard_api_key_interna
BEFORE INSERT OR UPDATE ON public.api_keys
FOR EACH ROW EXECUTE FUNCTION public.guard_api_key_interna();

-- A marca do log vem sempre da chave: a edge function `public-api` nao muda.
CREATE OR REPLACE FUNCTION public.marcar_log_de_chave_interna()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  NEW.interna := COALESCE(
    (SELECT k.interna FROM public.api_keys k WHERE k.id = NEW.api_key_id), false);
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.marcar_log_de_chave_interna() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS marcar_log_de_chave_interna ON public.api_request_logs;
CREATE TRIGGER marcar_log_de_chave_interna
BEFORE INSERT ON public.api_request_logs
FOR EACH ROW EXECUTE FUNCTION public.marcar_log_de_chave_interna();

-- Marca a chave do smoke pelo hash do segredo do Vault (mesmo SHA-256 em hex que
-- a edge function calcula) e o historico que ela ja gravou. Sem o segredo
-- (replay do zero) nao ha o que marcar.
DO $marca$
BEGIN
  IF to_regclass('vault.decrypted_secrets') IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.api_keys k
     SET interna = true
    FROM vault.decrypted_secrets s
   WHERE s.name = 'PUBLIC_API_SMOKE_KEY'
     AND k.key_hash = encode(sha256(convert_to(btrim(s.decrypted_secret, E' \t\r\n'), 'UTF8')), 'hex');

  IF NOT FOUND AND EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'PUBLIC_API_SMOKE_KEY') THEN
    RAISE WARNING 'E149: PUBLIC_API_SMOKE_KEY nao casa com nenhuma chave de api_keys; nada foi marcado';
  END IF;
END;
$marca$;

UPDATE public.api_request_logs l
   SET interna = true
  FROM public.api_keys k
 WHERE k.id = l.api_key_id
   AND k.interna;

-- Muda a assinatura: a versao de 2 parametros sai para a chamada nao ficar ambigua.
DROP FUNCTION IF EXISTS public.api_latency_stats(integer, integer);
CREATE OR REPLACE FUNCTION public.api_latency_stats(
  _hours integer DEFAULT 24,
  _limit integer DEFAULT 20,
  _incluir_internos boolean DEFAULT false
)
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
    AND (_incluir_internos OR NOT l.interna)
  GROUP BY l.path
  ORDER BY p95_ms DESC NULLS LAST
  LIMIT GREATEST(LEAST(_limit, 100), 1);
$function$;

REVOKE ALL ON FUNCTION public.api_latency_stats(integer, integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.api_latency_stats(integer, integer, boolean) TO authenticated, service_role;

DROP FUNCTION IF EXISTS public.api_latency_trend(integer, integer);
CREATE OR REPLACE FUNCTION public.api_latency_trend(
  _hours integer DEFAULT 24,
  _bucket_minutes integer DEFAULT 60,
  _incluir_internos boolean DEFAULT false
)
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
      AND (_incluir_internos OR NOT l.interna)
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

REVOKE ALL ON FUNCTION public.api_latency_trend(integer, integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.api_latency_trend(integer, integer, boolean) TO authenticated, service_role;

-- Chave interna conta so no proprio contador (o teto continua valendo para ela,
-- por chave) e nao entra em `api_org_rate_limits`, a cota da organizacao.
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
  v_count INTEGER;
  v_limit INTEGER;
BEGIN
  SELECT k.id, k.user_id, k.scopes, k.prefix, k.organization_id, k.interna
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
  DO UPDATE SET count = public.api_rate_limits.count + 1, updated_at = now()
  RETURNING count INTO v_count;

  -- Contador que decide liberacao do cliente: a conta inteira, somando as chaves.
  IF NOT v_key.interna THEN
    INSERT INTO public.api_org_rate_limits (organization_id, window_start, count)
    VALUES (v_key.organization_id, v_window, 1)
    ON CONFLICT ON CONSTRAINT api_org_rate_limits_window_key
    DO UPDATE SET count = public.api_org_rate_limits.count + 1, updated_at = now()
    RETURNING count INTO v_count;
  END IF;

  v_limit := COALESCE(_limit, public.api_org_quota(v_key.organization_id), 600);

  RETURN QUERY SELECT
    v_key.id,
    v_key.user_id,
    v_key.scopes,
    v_key.prefix,
    v_key.organization_id,
    (v_count <= v_limit)::boolean,
    v_count,
    (v_window + interval '1 hour');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.authenticate_api_key(TEXT, INTEGER) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.authenticate_api_key(TEXT, INTEGER) TO service_role;
