-- E022 (A-024): registro novo nao nasce sem empresa. Depende da E021 (20261227140500).
--
-- Cinco tabelas passam a NOT NULL. automation_alerts e lusha_dm_search_history
-- ganham a mesma exigencia como CHECK: os tipos do app ainda as tratam como
-- opcionais. retry_policy_advisories fica opcional: sem empresa = sugestao
-- global, gravada pelo ajustador de retentativas. dashboard_layouts fica opcional
-- ate a tela deixar de gravar sem empresa (arquivo em outra PR aberta).
--
-- Se sobrar linha antiga sem empresa numa tabela, a regra entra como gatilho de
-- gravacao nova e sai um WARNING; nada e apagado. Nao e CHECK NOT VALID porque
-- esse tambem recusa qualquer UPDATE da linha antiga, inclusive a eliminacao de
-- dados pessoais (LGPD).
--
-- Volta atras, por tabela:
--   ALTER TABLE public.<tabela> ALTER COLUMN organization_id DROP NOT NULL;
--   ALTER TABLE public.<tabela> DROP CONSTRAINT IF EXISTS <tabela>_empresa_obrigatoria;
--   DROP TRIGGER IF EXISTS <tabela>_empresa_obrigatoria ON public.<tabela>;

create or replace function public.exige_empresa()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  raise exception 'registro sem empresa em %', tg_table_name
    using errcode = 'not_null_violation', column = 'organization_id';
end
$fn$;

revoke all on function public.exige_empresa() from public, anon, authenticated;

DO $$
DECLARE
  _t record;
  _regra text;
  _sem_empresa integer;
BEGIN
  FOR _t IN
    SELECT * FROM (VALUES
      ('bulk_imports', true),
      ('deal_predictions', true),
      ('job_exports', true),
      ('lead_scores', true),
      ('scheduled_reports', true),
      ('automation_alerts', false),
      ('lusha_dm_search_history', false)
    ) AS v(tabela, vira_not_null)
  LOOP
    BEGIN
      _regra := _t.tabela || '_empresa_obrigatoria';
      EXECUTE format('SELECT count(*) FROM public.%I WHERE organization_id IS NULL', _t.tabela)
         INTO _sem_empresa;

      IF _sem_empresa > 0 THEN
        EXECUTE format('CREATE OR REPLACE TRIGGER %I BEFORE INSERT OR UPDATE OF organization_id ON public.%I '
                       'FOR EACH ROW WHEN (NEW.organization_id IS NULL) EXECUTE FUNCTION public.exige_empresa()',
                       _regra, _t.tabela);
        RAISE WARNING 'E022: % tem % linha(s) sem empresa; regra vale so para gravacao nova',
          _t.tabela, _sem_empresa;
      ELSIF _t.vira_not_null THEN
        EXECUTE format('ALTER TABLE public.%I ALTER COLUMN organization_id SET NOT NULL', _t.tabela);
      ELSIF NOT EXISTS (SELECT 1 FROM pg_constraint
                         WHERE conname = _regra AND conrelid = format('public.%I', _t.tabela)::regclass) THEN
        EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (organization_id IS NOT NULL)',
                       _t.tabela, _regra);
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'E022: % sem a regra (%)', _t.tabela, SQLERRM;
    END;
  END LOOP;
END;
$$;

COMMENT ON COLUMN public.api_request_logs.organization_id IS
  'Opcional (E022): chamada recusada antes de identificar a empresa da chave.';
COMMENT ON COLUMN public.audit_logs.organization_id IS
  'Opcional (E022): acao que nao pertence a uma empresa (conta do usuario, plataforma).';
COMMENT ON COLUMN public.client_error_reports.organization_id IS
  'Opcional (E022): erro de navegador antes do login ou de usuario sem vinculo.';
COMMENT ON COLUMN public.dashboard_layouts.organization_id IS
  'Opcional (E022): a tela ainda grava layout sem empresa ativa.';
COMMENT ON COLUMN public.deal_lost_reasons.organization_id IS
  'Opcional (E022): as regras de acesso so mostram a usuarios as linhas com empresa.';
COMMENT ON COLUMN public.feature_flags.organization_id IS
  'Opcional (E022): sem empresa = chave global, vale para todas.';
COMMENT ON COLUMN public.oauth_state_nonces.organization_id IS
  'Opcional (E022): conexao de conta de e-mail por usuario sem empresa.';
COMMENT ON COLUMN public.public_api_event_stream.organization_id IS
  'Opcional (E022): copia de audit_logs, que tambem registra acao sem empresa.';
COMMENT ON COLUMN public.retry_policy_advisories.organization_id IS
  'Opcional (E022): sem empresa = sugestao global, vista so por admin da plataforma.';
