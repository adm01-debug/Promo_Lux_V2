CREATE OR REPLACE FUNCTION public.get_sector_summary(p_user_id uuid)
 RETURNS TABLE(sector text, count bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role'
     AND (auth.uid() IS NULL OR p_user_id IS DISTINCT FROM auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado: só é permitido consultar o próprio usuário';
  END IF;
  RETURN QUERY
  SELECT COALESCE(c.sector, 'Outros') AS sector, COUNT(*) AS count
  FROM public.companies c
  WHERE c.user_id = p_user_id
  GROUP BY COALESCE(c.sector, 'Outros')
  ORDER BY count DESC;
END;
$function$
