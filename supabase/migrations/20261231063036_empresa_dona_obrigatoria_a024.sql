-- E022 / A-024: nenhum dado novo fica orfao (registro sem empresa dona).
-- Aprovacao humana: R3, pendente antes de aplicar em producao.
-- Medido em producao em 31/12: zero linhas com organization_id nulo nas 9 tabelas abaixo.
-- Rollback: supabase/voltas/volta-<este timestamp>_empresa_dona_obrigatoria_a024.sql

BEGIN;

-- Excecoes legitimas: `audit_logs` e `api_request_logs` guardam eventos que podem
-- nascer antes de existir empresa (login anonimo, erro de borda). Ficam opcionais
-- e documentadas aqui, de proposito.
COMMENT ON COLUMN public.audit_logs.organization_id IS
  'Excecao legítima da regra "nenhum registro sem empresa dona" (E022/A-024): '
  'eventos de login anonimo e de borda podem ocorrer antes do vinculo com a organizacao.';
COMMENT ON COLUMN public.api_request_logs.organization_id IS
  'Excecao legítima da regra "nenhum registro sem empresa dona" (E022/A-024): '
  'requisicao publica sem organizacao identificada.';

-- Regra: as 9 tabelas de dado de negocio passam a exigir empresa dona.
ALTER TABLE public.automation_alerts         ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE public.bulk_imports              ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE public.dashboard_layouts         ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE public.deal_predictions          ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE public.job_exports               ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE public.lead_scores               ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE public.lusha_dm_search_history   ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE public.retry_policy_advisories   ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE public.scheduled_reports         ALTER COLUMN organization_id SET NOT NULL;

-- Guard: recusa aplicar de novo se alguem reabrir a coluna sem atualizar a excecao.
DO $guarda$
DECLARE
  opcionais text[];
BEGIN
  SELECT array_agg(c.table_name ORDER BY c.table_name COLLATE "C") INTO opcionais
    FROM information_schema.columns c
    JOIN information_schema.tables t USING (table_schema, table_name)
   WHERE t.table_schema = 'public'
     AND t.table_type = 'BASE TABLE'
     AND c.column_name = 'organization_id'
     AND c.is_nullable = 'YES';

  -- A lista de excecoes documentadas. Se aparecer tabela nova sem empresa dona,
  -- nao documentada, a entrega e recusada de proposito.
  IF opcionais IS NOT NULL AND EXISTS (
       SELECT 1 FROM unnest(opcionais) x
        WHERE x NOT IN ('api_request_logs', 'audit_logs', 'client_error_reports',
                        'deal_lost_reasons', 'feature_flags', 'oauth_state_nonces',
                        'public_api_event_stream')
     ) THEN
    RAISE EXCEPTION 'E022: tabela sem empresa dona e sem excecao documentada: %', opcionais;
  END IF;
END
$guarda$;

COMMIT;
