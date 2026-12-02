-- Etapa 151 (achado G18-2): teto de gasto por organizacao nas integracoes pagas.
--
-- Problema: nao existe teto algum. O consumo de credito da Lusha ja e gravado
-- em public.lusha_credit_usage_log (etapa 149) e exibido (etapa 150), mas nada
-- impede um laco de repeticao de gerar fatura inesperada.
--
-- Decisao de produto tomada nesta etapa (a mais conservadora e reversivel):
--   * O teto e OPT-IN por organizacao. Sem linha em org_credit_budgets a
--     organizacao segue sem teto e o comportamento nao muda em nada — logo esta
--     migration, por si, nao pode bloquear uso legitimo de ninguem.
--   * Quando o admin define um teto, estourar o teto BLOQUEIA a chamada paga
--     (avisar sem bloquear nao impede a fatura, que e o risco do achado).
--   * Remover o teto e um DELETE pela propria RPC: reverter nao exige migration.
--
-- Fail-closed: a decisao vive em check_org_credit_budget. Quando a RPC nao
-- responde, quem chama RECUSA a chamada paga (ver
-- supabase/functions/_shared/org-credit-budget.ts) — teto que falha abrindo nao
-- e teto.
--
-- Fonte do consumo: a soma de lusha_credit_usage_log.credits_charged no mes
-- corrente (UTC), a mesma janela que o painel da etapa 150 mostra. Nao ha
-- contador paralelo para nao criar duas verdades sobre o mesmo gasto. A leitura
-- e um unico statement, mas o gasto so e gravado DEPOIS da resposta da API:
-- chamadas simultaneas podem ultrapassar o teto pela margem do que estiver em
-- voo. O teto e de custo mensal, nao de concorrencia — margem documentada, nao
-- esquecida.

CREATE TABLE IF NOT EXISTS public.org_credit_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider text NOT NULL,
  monthly_credit_limit integer NOT NULL,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_credit_budgets_provider_chk CHECK (provider IN ('lusha')),
  CONSTRAINT org_credit_budgets_limit_chk CHECK (monthly_credit_limit >= 0),
  CONSTRAINT org_credit_budgets_org_provider_key UNIQUE (organization_id, provider)
);

COMMENT ON TABLE public.org_credit_budgets IS
  'Etapa 151: teto mensal de credito pago por organizacao e provedor. Sem linha = sem teto.';

-- O Supabase concede privilegios a anon/authenticated por default privileges em
-- toda tabela nova em public; a escrita fica so nas RPCs SECURITY DEFINER.
REVOKE ALL ON public.org_credit_budgets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.org_credit_budgets TO authenticated;
GRANT ALL ON public.org_credit_budgets TO service_role;

ALTER TABLE public.org_credit_budgets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "org_credit_budgets_select_admin" ON public.org_credit_budgets;
CREATE POLICY "org_credit_budgets_select_admin"
  ON public.org_credit_budgets
  FOR SELECT TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "org_credit_budgets_service_role" ON public.org_credit_budgets;
CREATE POLICY "org_credit_budgets_service_role"
  ON public.org_credit_budgets
  FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE OR REPLACE TRIGGER trg_org_credit_budgets_updated_at
  BEFORE UPDATE ON public.org_credit_budgets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Quem mexeu no teto de custo entra na trilha de auditoria. log_audit_event_safe
-- (nao log_audit_event) porque esta tabela nao tem coluna user_id.
CREATE OR REPLACE TRIGGER trg_audit_org_credit_budgets
  AFTER INSERT OR UPDATE OR DELETE ON public.org_credit_budgets
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event_safe();

-- ---------------------------------------------------------------------------
-- Inicio do mes corrente em UTC, como timestamptz. O `AT TIME ZONE 'UTC'`
-- duplicado nao e descuido: o primeiro converte para hora UTC (timestamp sem
-- fuso) e o segundo devolve o instante correspondente como timestamptz. Sem o
-- segundo, a comparacao com created_at usaria o fuso do servidor e a janela do
-- mes mudaria de lugar. Mesma janela que o painel da etapa 150 usa no front
-- (src/hooks/useLushaCreditUsage.ts, monthStartIso).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._utc_month_start()
RETURNS timestamptz
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
$$;

REVOKE ALL ON FUNCTION public._utc_month_start() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._utc_month_start() TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Consumo do mes corrente (UTC), por organizacao e provedor.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._org_credit_used(_org_id uuid, _provider text)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(GREATEST(l.credits_charged, 0)), 0)::integer
  FROM public.lusha_credit_usage_log l
  WHERE _provider = 'lusha'
    AND l.organization_id = _org_id
    AND l.created_at >= public._utc_month_start();
$$;

REVOKE ALL ON FUNCTION public._org_credit_used(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._org_credit_used(uuid, text) TO service_role;

-- ---------------------------------------------------------------------------
-- Portao chamado pelas edge functions antes de cada chamada paga.
-- service_role apenas: quem decide gasto nao e o navegador.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_org_credit_budget(
  _org_id uuid,
  _provider text DEFAULT 'lusha',
  _units integer DEFAULT 1
)
RETURNS TABLE (
  allowed boolean,
  configured boolean,
  monthly_credit_limit integer,
  used_credits integer,
  remaining_credits integer,
  period_start timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _limit integer;
  _used integer;
  _units_norm integer := GREATEST(COALESCE(_units, 1), 0);
BEGIN
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'organizacao obrigatoria para verificar teto de credito' USING ERRCODE = '22023';
  END IF;

  SELECT b.monthly_credit_limit INTO _limit
  FROM public.org_credit_budgets b
  WHERE b.organization_id = _org_id AND b.provider = _provider;

  IF _limit IS NULL THEN
    -- Sem teto configurado: libera e diz que nao ha teto (configured = false),
    -- para quem chama registrar a diferenca entre "dentro do teto" e "sem teto".
    RETURN QUERY SELECT true, false, NULL::integer, public._org_credit_used(_org_id, _provider),
                        NULL::integer, public._utc_month_start();
    RETURN;
  END IF;

  _used := public._org_credit_used(_org_id, _provider);

  RETURN QUERY SELECT
    (_used + _units_norm) <= _limit,
    true,
    _limit,
    _used,
    GREATEST(_limit - _used, 0),
    public._utc_month_start();
END;
$$;

REVOKE ALL ON FUNCTION public.check_org_credit_budget(uuid, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_org_credit_budget(uuid, text, integer) TO service_role;

-- ---------------------------------------------------------------------------
-- Leitura do painel: teto + consumo + saldo. Custo e informacao de admin.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.org_credit_budget_status(
  _org_id uuid,
  _provider text DEFAULT 'lusha'
)
RETURNS TABLE (
  configured boolean,
  monthly_credit_limit integer,
  used_credits integer,
  remaining_credits integer,
  exceeded boolean,
  period_start timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _limit integer;
  _used integer;
  _updated timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode consultar teto de credito' USING ERRCODE = '42501';
  END IF;

  SELECT b.monthly_credit_limit, b.updated_at INTO _limit, _updated
  FROM public.org_credit_budgets b
  WHERE b.organization_id = _org_id AND b.provider = _provider;

  _used := public._org_credit_used(_org_id, _provider);

  RETURN QUERY SELECT
    (_limit IS NOT NULL),
    _limit,
    _used,
    CASE WHEN _limit IS NULL THEN NULL ELSE GREATEST(_limit - _used, 0) END,
    (_limit IS NOT NULL AND _used >= _limit),
    public._utc_month_start(),
    _updated;
END;
$$;

REVOKE ALL ON FUNCTION public.org_credit_budget_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.org_credit_budget_status(uuid, text) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Escrita do teto. _monthly_credit_limit NULL remove o teto (volta ao estado
-- de antes desta etapa) — reverter nao precisa de migration.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_org_credit_budget(
  _org_id uuid,
  _monthly_credit_limit integer,
  _provider text DEFAULT 'lusha'
)
RETURNS TABLE (
  configured boolean,
  monthly_credit_limit integer,
  used_credits integer,
  remaining_credits integer,
  exceeded boolean,
  period_start timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode definir teto de credito' USING ERRCODE = '42501';
  END IF;

  IF _provider IS NULL OR _provider NOT IN ('lusha') THEN
    RAISE EXCEPTION 'provedor sem teto suportado: %', coalesce(_provider, 'null') USING ERRCODE = '22023';
  END IF;

  IF _monthly_credit_limit IS NULL THEN
    DELETE FROM public.org_credit_budgets
     WHERE organization_id = _org_id AND provider = _provider;
  ELSE
    IF _monthly_credit_limit < 0 THEN
      RAISE EXCEPTION 'teto de credito nao pode ser negativo' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.org_credit_budgets (organization_id, provider, monthly_credit_limit, updated_by)
    VALUES (_org_id, _provider, _monthly_credit_limit, auth.uid())
    ON CONFLICT ON CONSTRAINT org_credit_budgets_org_provider_key
    DO UPDATE SET monthly_credit_limit = EXCLUDED.monthly_credit_limit,
                  updated_by = EXCLUDED.updated_by,
                  updated_at = now();
  END IF;

  RETURN QUERY SELECT * FROM public.org_credit_budget_status(_org_id, _provider);
END;
$$;

REVOKE ALL ON FUNCTION public.set_org_credit_budget(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_org_credit_budget(uuid, integer, text) TO authenticated;
