CREATE OR REPLACE FUNCTION public.lixeira_restaurar(_org_id uuid, _tabela text, _id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_linhas integer;
BEGIN
  PERFORM public.exigir_aal2_admin();
  PERFORM public.lixeira_exige_admin(_org_id, _tabela);

  EXECUTE format(
    'UPDATE public.%I SET deleted_at = NULL
      WHERE id = $1 AND organization_id = $2 AND deleted_at IS NOT NULL',
    _tabela
  ) USING _id, _org_id;

  GET DIAGNOSTICS v_linhas = ROW_COUNT;
  RETURN v_linhas;
END;
$function$
