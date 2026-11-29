-- Etapa 100 (achado G29-1): grava closed_at quando o negocio entra em etapa
-- de ganho ou perda, e limpa quando ele volta para etapa aberta.
--
-- Antes disso o campo nunca era escrito: 15 ocorrencias no repositorio, nenhuma
-- escrita. Ranking (20261122180000_org_leaderboard.sql:7,9,44,45), metas
-- (20261122170000_sales_goals.sql:95,96), proxima melhor acao
-- (20261122270000_next_best_action.sql:187) e previsao
-- (20261121193000_*.sql:288) leem closed_at e mostravam zero para sempre.
--
-- No BANCO e nao no front: a API publica (supabase/functions/public-api) e o
-- motor de fluxos tambem movem negocios. Um gatilho cobre os tres caminhos.
--
-- Valores de deal_stages.type confirmados no CHECK da tabela
-- (20260422202642_*.sql:12): 'open' | 'won' | 'lost' -- nao presumidos.

CREATE OR REPLACE FUNCTION public.set_deal_closed_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_to text;
BEGIN
  SELECT s.type INTO v_to FROM public.deal_stages s WHERE s.id = NEW.stage_id;

  -- Sem etapa conhecida nao ha o que marcar.
  IF v_to IS NULL THEN
    RETURN NEW;
  END IF;

  IF v_to IN ('won', 'lost') THEN
    -- Nao sobrescreve a data de fechamento original.
    NEW.closed_at := COALESCE(NEW.closed_at, now());
  ELSE
    -- Etapa aberta: mantem o que veio. O caso real aqui NAO e "voltar de
    -- fechada para aberta" -- validate_deal_stage_transition (etapa 106)
    -- recusa essa transicao para todos os papeis. Este ramo existe para o
    -- UPDATE que nao toca a etapa de um negocio que ja estava aberto e para
    -- bases anteriores a 20261128220000, onde closed_at orfao pode existir.
    -- Limpar aqui apagaria historico se a etapa 106 fosse relaxada no futuro,
    -- entao so limpamos quando o negocio nunca esteve fechado.
    IF NEW.closed_at IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.deal_stages o
      WHERE o.id = OLD.stage_id AND o.type IN ('won', 'lost')
    ) THEN
      NEW.closed_at := NULL;
    END IF;
  END IF;

  RETURN NEW;
END
$$;

COMMENT ON FUNCTION public.set_deal_closed_at() IS
  'Preenche closed_at ao entrar em etapa won/lost e limpa ao voltar para aberta (etapa 100 / G29-1).';

-- BEFORE UPDATE OF stage_id: so roda quando a etapa muda, sem custo em UPDATE
-- de titulo, valor ou posicao.
-- Nome 'trg_deals_set_closed_at' obedece a ordenacao alfabetica citada em
-- 20261128220000_*.sql:53-56 -- 'trg_deals_s_' roda antes de
-- 'trg_deals_a_valida_transicao_etapa', que assim ja ve o closed_at resolvido.
DROP TRIGGER IF EXISTS trg_deals_set_closed_at ON public.deals;
CREATE TRIGGER trg_deals_set_closed_at
  BEFORE UPDATE OF stage_id ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.set_deal_closed_at();

-- Tambem no INSERT: o negocio pode nascer direto numa etapa fechada (API
-- publica e motor de fluxos criam assim).
DROP TRIGGER IF EXISTS trg_deals_set_closed_at_insert ON public.deals;
CREATE TRIGGER trg_deals_set_closed_at_insert
  BEFORE INSERT ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.set_deal_closed_at();

REVOKE EXECUTE ON FUNCTION public.set_deal_closed_at() FROM anon, authenticated;