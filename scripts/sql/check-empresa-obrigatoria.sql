-- E022 (A-024): organization_id opcional em tabela de `public` so com motivo
-- conhecido. Somente leitura.
DO $$
DECLARE
  _fora text;
BEGIN
  SELECT string_agg(c.relname, ', ' ORDER BY c.relname) INTO _fora
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'organization_id' AND NOT a.attisdropped
   WHERE c.relkind IN ('r', 'p')
     AND NOT a.attnotnull
     -- Excecoes documentadas no COMMENT da coluna.
     AND c.relname NOT IN (
       'api_request_logs', 'audit_logs', 'client_error_reports', 'dashboard_layouts', 'deal_lost_reasons',
       'feature_flags', 'oauth_state_nonces', 'public_api_event_stream', 'retry_policy_advisories')
     -- Exigencia feita por CHECK validado.
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint k
        WHERE k.conrelid = c.oid AND k.convalidated
          AND k.conname = c.relname || '_empresa_obrigatoria');

  IF _fora IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU: organization_id opcional sem excecao documentada em: %', _fora;
  END IF;
  RAISE NOTICE 'OK: organization_id obrigatorio, salvo as excecoes documentadas';
END;
$$;
