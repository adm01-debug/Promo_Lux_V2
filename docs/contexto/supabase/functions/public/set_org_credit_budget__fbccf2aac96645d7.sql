CREATE OR REPLACE FUNCTION public.set_org_credit_budget(_org_id uuid, _monthly_credit_limit integer, _provider text DEFAULT 'lusha'::text)
 RETURNS TABLE(configured boolean, monthly_credit_limit integer, used_credits integer, remaining_credits integer, exceeded boolean, period_start timestamp with time zone, updated_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.exigir_aal2_admin();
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
$function$
