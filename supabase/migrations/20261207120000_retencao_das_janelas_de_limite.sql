-- Retenção das tabelas de janela de limite — todas cresciam sem teto
--
-- Medido em produção (2026-12-07): `auth_rate_limits` guardava tentativa de
-- login desde 01/08, `api_rate_limits` desde 24/11, `api_org_rate_limits`
-- desde 02/12, sem nenhum expurgo. `prune_auth_rate_limits()` existe desde
-- 13/05 e nunca foi agendada: nenhum `cron.job` a chama. As demais tabelas de
-- janela (`api_rate_limits`, `api_org_rate_limits`, `oracle_rate_limits`) nem
-- têm função de expurgo.
--
-- Dado que fica preso aqui: identificador de tentativa de login e chave de API
-- usada, o que é dado pessoal/rastreável sob a LGPD. A janela de uso real é de
-- minutos; 7 dias é folga suficiente para diagnóstico e auditoria de abuso.

CREATE OR REPLACE FUNCTION public.prune_rate_limit_windows(retention_days int DEFAULT 7)
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  total int := 0;
  n int;
BEGIN
  DELETE FROM public.auth_rate_limits
  WHERE last_attempt < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS n = ROW_COUNT; total := total + n;

  DELETE FROM public.api_rate_limits
  WHERE window_start < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS n = ROW_COUNT; total := total + n;

  DELETE FROM public.api_org_rate_limits
  WHERE window_start < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS n = ROW_COUNT; total := total + n;

  DELETE FROM public.oracle_rate_limits
  WHERE window_start < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS n = ROW_COUNT; total := total + n;

  RETURN total;
END;
$$;

REVOKE ALL ON FUNCTION public.prune_rate_limit_windows(int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prune_rate_limit_windows(int) TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    -- Mantém viva a função antiga, que já é a que o código documenta.
    PERFORM cron.unschedule(j.jobname) FROM cron.job j
    WHERE j.jobname IN ('prune-auth-rate-limits-daily', 'daily-rate-limit-retention');
    PERFORM cron.schedule(
      'daily-rate-limit-retention',
      '33 3 * * *',
      $CRON$
        SELECT public.prune_auth_rate_limits();
        SELECT public.prune_rate_limit_windows(7);
      $CRON$
    );
  END IF;
END $$;
