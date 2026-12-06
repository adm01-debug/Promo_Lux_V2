CREATE OR REPLACE FUNCTION public.recalcular_ciclo_de_vida_empresa(p_company_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_novo text;
  v_antigo text;
  v_org uuid;
BEGIN
  SELECT c.lifecycle_stage, c.organization_id
    INTO v_antigo, v_org
    FROM public.companies c
   WHERE c.id = p_company_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_novo := public.calcular_ciclo_de_vida_empresa(p_company_id);
  IF v_novo IS NOT DISTINCT FROM v_antigo THEN
    RETURN v_novo;
  END IF;

  UPDATE public.companies
     SET lifecycle_stage = v_novo,
         lifecycle_changed_at = now()
   WHERE id = p_company_id;

  INSERT INTO public.company_lifecycle_history (organization_id, company_id, from_stage, to_stage)
  VALUES (v_org, p_company_id, v_antigo, v_novo);

  RETURN v_novo;
END $function$
