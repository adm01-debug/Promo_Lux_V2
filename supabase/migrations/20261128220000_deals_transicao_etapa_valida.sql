-- Etapa 106 (achado G29-2): impede transicao invalida entre etapas do funil.
--
-- Antes disso qualquer caminho movia o negocio de qualquer etapa para
-- qualquer outra: DealsView.tsx:70-74 (arrastar), DealDetailDrawer.tsx:96
-- (select), a API publica e o motor de fluxos. Negocio ganho voltava para
-- "contato inicial" e inflava a contagem de conversao.
--
-- A regra e deliberadamente permissiva (ver src/lib/deal-stages.ts): mover
-- entre etapas abertas em qualquer direcao continua livre -- voltar uma etapa
-- e legitimo. O que bloqueia e sair de uma etapa fechada (won/lost), porque
-- isso limparia closed_at e destruiria o historico de fechamento, e trocar
-- diretamente entre ganho e perdido.

CREATE OR REPLACE FUNCTION public.validate_deal_stage_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_from text;
  v_to   text;
BEGIN
  IF NEW.stage_id IS NULL OR NEW.stage_id IS NOT DISTINCT FROM OLD.stage_id THEN
    RETURN NEW;
  END IF;

  SELECT s.type INTO v_from FROM public.deal_stages s WHERE s.id = OLD.stage_id;
  SELECT s.type INTO v_to   FROM public.deal_stages s WHERE s.id = NEW.stage_id;

  -- Sem etapa de origem conhecida nao ha transicao a validar.
  IF v_from IS NULL OR v_to IS NULL THEN
    RETURN NEW;
  END IF;

  IF v_from IN ('won', 'lost') AND v_to NOT IN ('won', 'lost') THEN
    RAISE EXCEPTION 'negocio fechado (%) nao volta para etapa aberta (%)', v_from, v_to
      USING ERRCODE = 'check_violation';
  END IF;

  IF v_from IN ('won', 'lost') AND v_to IN ('won', 'lost') AND v_from <> v_to THEN
    RAISE EXCEPTION 'nao e possivel trocar diretamente entre ganho e perdido (% -> %)', v_from, v_to
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END
$$;

COMMENT ON FUNCTION public.validate_deal_stage_transition() IS
  'Bloqueia sair de etapa fechada e trocar ganho<->perdido direto (etapa 106 / G29-2).';

-- Nome escolhido para rodar DEPOIS de trg_deals_set_closed_at: gatilhos BEFORE
-- disparam em ordem alfabetica, e 'trg_deals_a_' < 'trg_deals_s_'. Assim o
-- closed_at ja foi resolvido quando a validacao recusa, e a excecao aborta a
-- transacao inteira -- nenhuma das duas escritas fica pela metade.
DROP TRIGGER IF EXISTS trg_deals_a_valida_transicao_etapa ON public.deals;
CREATE TRIGGER trg_deals_a_valida_transicao_etapa
  BEFORE UPDATE OF stage_id ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.validate_deal_stage_transition();

REVOKE EXECUTE ON FUNCTION public.validate_deal_stage_transition() FROM anon, authenticated;