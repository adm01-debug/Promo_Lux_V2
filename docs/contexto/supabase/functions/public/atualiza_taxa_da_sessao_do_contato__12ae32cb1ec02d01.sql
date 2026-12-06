CREATE OR REPLACE FUNCTION public.atualiza_taxa_da_sessao_do_contato()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sessao uuid := coalesce(NEW.session_id, OLD.session_id);
  v_taxa numeric;
BEGIN
  IF v_sessao IS NULL THEN
    RETURN NULL;
  END IF;
  v_taxa := public.calcular_taxa_enriquecimento(v_sessao);
  BEGIN
    UPDATE public.lusha_search_sessions
       SET enrichment_rate = v_taxa
     WHERE id = v_sessao
       AND enrichment_rate IS DISTINCT FROM v_taxa;
  EXCEPTION WHEN foreign_key_violation THEN
    RAISE WARNING 'taxa da sessao % nao recalculada: %', v_sessao, SQLERRM;
  END;
  RETURN NULL;
END $function$
