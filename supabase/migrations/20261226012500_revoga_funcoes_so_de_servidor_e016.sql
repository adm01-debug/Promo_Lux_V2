-- E016 / A-018: 31 funcoes SECURITY DEFINER que so o servidor usa deixam de ser
-- executaveis por `authenticated` (e, com isso, de ser RPC aberta a qualquer
-- pessoa logada em /rest/v1/rpc/<nome>).
--
-- Quem continua chamando (nenhum depende do grant de `authenticated`):
--   * edge functions com a chave service_role (grant explicito abaixo);
--   * pg_cron, que roda como `postgres` (dono das funcoes);
--   * outras funcoes SECURITY DEFINER e gatilhos SECURITY DEFINER, que rodam
--     como o dono.
--
-- Ficam abertas de proposito (usadas com o JWT do usuario, por policy, visao ou
-- DEFAULT de coluna): todas as que o front chama por supabase.rpc,
-- message_channel_secret (message-send no envio manual), is_org_member,
-- has_role, has_org_role, has_permission, pode_ver_registro,
-- aal2_quando_mfa_obrigatorio e default_sla_seconds.
--
-- Volta atras (por funcao):
--   GRANT EXECUTE ON FUNCTION public.<nome>(<argumentos>) TO authenticated;

DO $$
DECLARE
  _nomes text[] := ARRAY[
    -- chamadas so por edge function com service_role
    'advance_recipient_step',              -- campaign-dispatch
    'is_places_api_new_enabled',           -- gmaps-proxy
    'log_automation_event',                -- scrape-queue-worker
    'pg_net_health',                       -- pg-net-watchdog
    'pg_net_watchdog_should_notify',       -- pg-net-watchdog
    'replay_instagram_dead_letter_batch',  -- instagram-dlq-replay
    'system_recovery_health',              -- system-recovery-status
    'touch_api_key',                       -- public-api
    'verify_api_key',                      -- public-api
    -- chamadas so por pg_cron
    'capture_db_health_snapshot',
    'capture_sla_snapshot',
    'fn_web_scrape_regression_check',
    -- chamadas so de dentro do proprio banco
    'api_org_quota',
    'assert_service_or_platform_admin',
    'chamada_de_servico',
    'compute_deal_prediction',
    'compute_lead_score',
    'count_recent_org_violations',
    'erase_subject_data',
    'ip_blocked_org',
    'is_ip_allowed',
    'lead_score_amostra',
    'lead_score_bruto',
    'lead_score_bruto_stakeholder',
    'lead_score_com_modelo',
    'lead_score_features',
    'pii_active_rules',
    'pii_redact_jsonb',
    'quer_notificacao',
    'refresh_deal_prediction',
    'refresh_lead_score'
  ];
  _f record;
  _abertas text;
BEGIN
  FOR _f IN
    SELECT p.oid::regprocedure AS assinatura
      FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.proname = ANY (_nomes)
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', _f.assinatura);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', _f.assinatura);
  END LOOP;

  -- Pos-condicao: se sobrou alguma aberta (grant herdado de outro papel), a
  -- migration falha em vez de ficar registrada como aplicada sem efeito.
  SELECT string_agg(p.oid::regprocedure::text, ', ')
    INTO _abertas
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.proname = ANY (_nomes)
     AND has_function_privilege('authenticated', p.oid, 'EXECUTE');

  IF _abertas IS NOT NULL THEN
    RAISE EXCEPTION 'E016: ainda executaveis por authenticated: %', _abertas;
  END IF;
END
$$;
