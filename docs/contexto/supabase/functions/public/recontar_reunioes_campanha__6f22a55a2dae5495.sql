CREATE OR REPLACE FUNCTION public.recontar_reunioes_campanha(p_org_id uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_empresa record;
  v_total integer := 0;
  v_passos integer := 0;
BEGIN
  FOR v_empresa IN
    SELECT id FROM public.companies
     WHERE lifecycle_stage = 'cliente'
       AND deleted_at IS NULL
       AND (p_org_id IS NULL OR organization_id = p_org_id)
  LOOP
    v_total := v_total + public.registrar_reuniao_campanha(v_empresa.id, NULL);
    v_passos := v_passos + 1;
  END LOOP;
  RETURN v_passos;
END;
$function$
