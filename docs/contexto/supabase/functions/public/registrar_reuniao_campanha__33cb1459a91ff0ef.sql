CREATE OR REPLACE FUNCTION public.registrar_reuniao_campanha(p_company_id uuid, p_deal_id uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_empresa public.companies;
  v_inseridas integer := 0;
BEGIN
  SELECT * INTO v_empresa FROM public.companies WHERE id = p_company_id;
  IF NOT FOUND OR v_empresa.deleted_at IS NOT NULL THEN
    RETURN 0;
  END IF;
  IF v_empresa.lifecycle_stage IS DISTINCT FROM 'cliente' THEN
    RETURN 0;
  END IF;

  -- Uma linha por empresa+campanha; so a primeira soma no contador.
  WITH inseridas AS (
    INSERT INTO public.campaign_meetings (organization_id, campaign_id, company_id, deal_id)
    SELECT r.organization_id, r.campaign_id, r.company_id, p_deal_id
    FROM (
      SELECT DISTINCT ON (organization_id, campaign_id)
             organization_id, campaign_id, company_id
      FROM public.campaign_recipients
      WHERE company_id = p_company_id
      ORDER BY organization_id, campaign_id, created_at
    ) r
    ON CONFLICT (company_id, campaign_id) DO NOTHING
    RETURNING campaign_id
  )
  UPDATE public.campaigns c
     SET meetings = c.meetings + 1
   WHERE c.id IN (SELECT campaign_id FROM inseridas);

  GET DIAGNOSTICS v_inseridas = ROW_COUNT;
  RETURN v_inseridas;
END;
$function$
