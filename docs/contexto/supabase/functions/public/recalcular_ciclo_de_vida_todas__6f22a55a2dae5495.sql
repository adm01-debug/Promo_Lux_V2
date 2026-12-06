CREATE OR REPLACE FUNCTION public.recalcular_ciclo_de_vida_todas(p_org_id uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_id uuid;
  v_n integer := 0;
BEGIN
  FOR v_id IN
    SELECT id FROM public.companies
     WHERE deleted_at IS NULL
       AND (p_org_id IS NULL OR organization_id = p_org_id)
  LOOP
    PERFORM public.recalcular_ciclo_de_vida_empresa(v_id);
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END $function$
