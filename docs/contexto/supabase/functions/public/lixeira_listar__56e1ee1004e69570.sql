CREATE OR REPLACE FUNCTION public.lixeira_listar(_org_id uuid, _tabela text, _coluna_rotulo text, _limite integer DEFAULT 200)
 RETURNS TABLE(id uuid, rotulo text, deleted_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.lixeira_exige_admin(_org_id, _tabela);

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
     WHERE c.table_schema = 'public'
       AND c.table_name   = _tabela
       AND c.column_name  = _coluna_rotulo
       AND c.data_type IN ('text','character varying','character')
  ) THEN
    RAISE EXCEPTION 'coluna de rotulo invalida para %: %', _tabela, _coluna_rotulo
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY EXECUTE format(
    'SELECT t.id, t.%I::text, t.deleted_at
       FROM public.%I t
      WHERE t.organization_id = $1
        AND t.deleted_at IS NOT NULL
      ORDER BY t.deleted_at DESC
      LIMIT $2',
    _coluna_rotulo, _tabela
  ) USING _org_id, LEAST(GREATEST(COALESCE(_limite, 200), 1), 1000);
END;
$function$
