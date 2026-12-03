CREATE OR REPLACE FUNCTION public.org_credit_budget_status(_org_id uuid, _provider text DEFAULT 'lusha'::text)
 RETURNS TABLE(configured boolean, monthly_credit_limit integer, used_credits integer, remaining_credits integer, exceeded boolean, period_start timestamp with time zone, updated_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
