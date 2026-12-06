CREATE OR REPLACE FUNCTION public.atualiza_taxa_da_sessao_lusha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sessao uuid := coalesce(NEW.id, OLD.id);
  v_taxa numeric;
BEGIN
  v_taxa := public.calcular_taxa_enriquecimento(v_sessao);
  BEGIN
    SET CONSTRAINTS ALL DEFERRED;
    UPDATE public.lusha_search_sessions
       SET enrichment_rate = v_taxa
     WHERE id = v_sessao
       AND enrichment_rate IS DISTINCT FROM v_taxa;
  EXCEPTION WHEN foreign_key_violation THEN
    RAISE WARNING 'taxa da sessao % nao recalculada: %', v_sessao, SQLERRM;
  END;
  RETURN NULL;
END $function$
