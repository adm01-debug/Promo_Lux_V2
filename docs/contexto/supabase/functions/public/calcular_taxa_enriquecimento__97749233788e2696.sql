CREATE OR REPLACE FUNCTION public.calcular_taxa_enriquecimento(p_sessao uuid)
 RETURNS numeric
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN coalesce(total_found, 0) <= 0 THEN NULL
    -- O teto em 100 existe porque `total_found` e gravado no fim da busca,
    -- depois dos contatos: enquanto a sessao roda, mais contatos enriquecidos
    -- que o total declarado produziriam 150%, 200% no painel.
    ELSE least(100, round(
      100.0 * (
        SELECT count(*) FROM public.lusha_contacts c
        WHERE c.session_id = s.id AND c.enrichment_status = 'enriched'
      ) / total_found,
      2
    ))
  END
  FROM public.lusha_search_sessions s
  WHERE s.id = p_sessao;
$function$
