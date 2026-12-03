CREATE OR REPLACE FUNCTION public.check_org_credit_budget(_org_id uuid, _provider text DEFAULT 'lusha'::text, _units integer DEFAULT 1)
 RETURNS TABLE(allowed boolean, configured boolean, monthly_credit_limit integer, used_credits integer, remaining_credits integer, period_start timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
