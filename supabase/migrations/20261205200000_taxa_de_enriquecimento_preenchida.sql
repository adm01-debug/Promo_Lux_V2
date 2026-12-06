-- Item C3 da reverificacao 2026-12-05: `enrichment_rate` esta documentada em
-- docs/LUSHA-INTEGRATION.md como coluna calculada ("% enriquecidos
-- (GENERATED)"), mas em producao ela nasceu `is_generated = NEVER`, sem
-- expressao e sem nenhum escritor: `oracle-search-decisors`, `lusha-search` e
-- `oracle-push-bitrix` atualizam total_found/total_duplicates/total_errors e
-- nunca a taxa. Resultado: todo painel de busca Lusha mostra a taxa vazia.
--
-- Nao da para virar GENERATED: a conta depende de outra tabela
-- (lusha_contacts), e expressao de coluna gerada so enxerga a propria linha.
-- O caminho e trigger, que cobre os tres escritores sem alterar codigo deles.

CREATE OR REPLACE FUNCTION public.calcular_taxa_enriquecimento(p_sessao uuid)
RETURNS numeric
LANGUAGE sql
STABLE
SET search_path = public
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.calcular_taxa_enriquecimento(uuid) FROM public, anon, authenticated;

-- A taxa depende de duas tabelas, entao o recalcamento roda em dois gatilhos:
-- um na sessao (contadores/fim da busca) e outro nos contatos (enriquecimento).
CREATE OR REPLACE FUNCTION public.atualiza_taxa_da_sessao_lusha()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sessao uuid := coalesce(NEW.id, OLD.id);
  v_taxa numeric;
BEGIN
  v_taxa := public.calcular_taxa_enriquecimento(v_sessao);
  -- Sem UPDATE ... WHERE taxa IS DISTINCT FROM: o gatilho da sessao chamaria a
  -- si mesmo. A taxa e sempre funcao dos contadores, entao regravar e seguro.
  UPDATE public.lusha_search_sessions
     SET enrichment_rate = v_taxa
   WHERE id = v_sessao
     AND enrichment_rate IS DISTINCT FROM v_taxa;
  RETURN NULL;
END $$;

REVOKE ALL ON FUNCTION public.atualiza_taxa_da_sessao_lusha() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_lss_calcula_taxa ON public.lusha_search_sessions;
CREATE TRIGGER trg_lss_calcula_taxa
  AFTER INSERT OR UPDATE OF total_found, total_enriched ON public.lusha_search_sessions
  FOR EACH ROW EXECUTE FUNCTION public.atualiza_taxa_da_sessao_lusha();

CREATE OR REPLACE FUNCTION public.atualiza_taxa_da_sessao_do_contato()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sessao uuid := coalesce(NEW.session_id, OLD.session_id);
  v_taxa numeric;
BEGIN
  IF v_sessao IS NULL THEN
    RETURN NULL;
  END IF;
  v_taxa := public.calcular_taxa_enriquecimento(v_sessao);
  UPDATE public.lusha_search_sessions
     SET enrichment_rate = v_taxa
   WHERE id = v_sessao
     AND enrichment_rate IS DISTINCT FROM v_taxa;
  RETURN NULL;
END $$;

REVOKE ALL ON FUNCTION public.atualiza_taxa_da_sessao_do_contato() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_lc_calcula_taxa ON public.lusha_contacts;
CREATE TRIGGER trg_lc_calcula_taxa
  AFTER INSERT OR UPDATE OF enrichment_status OR DELETE ON public.lusha_contacts
  FOR EACH ROW EXECUTE FUNCTION public.atualiza_taxa_da_sessao_do_contato();

-- Preenche o historico que ja existe (a sessao aberta hoje esta nula).
UPDATE public.lusha_search_sessions
   SET enrichment_rate = public.calcular_taxa_enriquecimento(id)
 WHERE coalesce(total_found, 0) > 0;

COMMENT ON COLUMN public.lusha_search_sessions.enrichment_rate IS
  'Percentual de contatos da sessao com enrichment_status = enriched. Mantido por trigger (trg_lss_calcula_taxa / trg_lc_calcula_taxa).';
