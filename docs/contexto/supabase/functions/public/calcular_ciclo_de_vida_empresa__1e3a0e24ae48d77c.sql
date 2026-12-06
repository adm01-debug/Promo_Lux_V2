CREATE OR REPLACE FUNCTION public.calcular_ciclo_de_vida_empresa(p_company_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_stage text;
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.campaign_recipients r
     WHERE r.company_id = p_company_id AND r.unsubscribed_at IS NOT NULL
  ) OR EXISTS (
    SELECT 1
      FROM public.deals d
      JOIN public.deal_stages s ON s.id = d.stage_id
     WHERE d.company_id = p_company_id
       AND d.deleted_at IS NULL
       AND s.type = 'lost'
  ) THEN
    RETURN 'churn';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.deals d
      JOIN public.deal_stages s ON s.id = d.stage_id
     WHERE d.company_id = p_company_id
       AND d.deleted_at IS NULL
       AND s.type = 'won'
  ) THEN
    RETURN 'cliente';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.deals d
      LEFT JOIN public.deal_stages s ON s.id = d.stage_id
     WHERE d.company_id = p_company_id
       AND d.deleted_at IS NULL
       AND (s.type IS NULL OR s.type = 'open')
  ) THEN
    RETURN 'oportunidade';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.campaign_recipients r
     WHERE r.company_id = p_company_id AND r.replied_at IS NOT NULL
  ) THEN
    RETURN 'sql';
  END IF;

  SELECT CASE WHEN c.ipc_score >= public.ipc_qualified_threshold() THEN 'mql' ELSE 'lead' END
    INTO v_stage
    FROM public.companies c
   WHERE c.id = p_company_id;

  RETURN COALESCE(v_stage, 'lead');
END $function$
