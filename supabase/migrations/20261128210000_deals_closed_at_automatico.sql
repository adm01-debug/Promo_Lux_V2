-- Etapa 100 (achado G29-1): grava closed_at quando o negocio entra em etapa
-- de ganho ou perda, e limpa quando volta para etapa aberta.
--
-- O campo existia desde 20260422202642:33 mas nunca era escrito -- nem pelo
-- front, nem pela API publica, nem pelo motor de fluxos. As seis leituras
-- (ranking 20261122180000:7,9,44,45; metas 20261122170000:95,96; next best
-- action 20261122270000:187; previsao 20261121193000:288) mostram zero.
--
-- No banco, e nao no onSuccess do front (src/hooks/useDeals.ts), porque a API
-- publica e o motor de fluxos tambem movem negocios: um gatilho cobre todos os
-- caminhos. Valores de deal_stages.type conferidos no CHECK da tabela
-- (20260422202642:10): 'open' | 'won' | 'lost'.

CREATE OR REPLACE FUNCTION public.set_deal_closed_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_type text;
BEGIN
  IF NEW.stage_id IS NULL OR NEW.stage_id IS NOT DISTINCT FROM OLD.stage_id THEN
    RETURN NEW;
  END IF;

  SELECT s.type INTO v_type
  FROM public.deal_stages s
  WHERE s.id = NEW.stage_id;

  IF v_type IN ('won', 'lost') THEN
    -- Nao sobrescreve uma data ja registrada (reentrada na mesma etapa fechada).
    IF NEW.closed_at IS NULL THEN
      NEW.closed_at := now();
    END IF;
  ELSE
    -- Voltou para etapa aberta (ou a etapa sumiu): deixa de estar fechado.
    NEW.closed_at := NULL;
  END IF;

  RETURN NEW;
END
$$;

COMMENT ON FUNCTION public.set_deal_closed_at() IS
  'Mantem deals.closed_at coerente com deal_stages.type (etapa 100 / G29-1).';

DROP TRIGGER IF EXISTS trg_deals_set_closed_at ON public.deals;
CREATE TRIGGER trg_deals_set_closed_at
  BEFORE UPDATE OF stage_id ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.set_deal_closed_at();

-- Insercao direta ja numa etapa fechada (importacao, API publica, seeds).
CREATE OR REPLACE FUNCTION public.set_deal_closed_at_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_type text;
BEGIN
  IF NEW.stage_id IS NULL OR NEW.closed_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  SELECT s.type INTO v_type
  FROM public.deal_stages s
  WHERE s.id = NEW.stage_id;

  IF v_type IN ('won', 'lost') THEN
    NEW.closed_at := now();
  END IF;

  RETURN NEW;
END
$$;

COMMENT ON FUNCTION public.set_deal_closed_at_insert() IS
  'Preenche deals.closed_at no INSERT quando o negocio ja nasce em etapa fechada (etapa 100 / G29-1).';

DROP TRIGGER IF EXISTS trg_deals_set_closed_at_insert ON public.deals;
CREATE TRIGGER trg_deals_set_closed_at_insert
  BEFORE INSERT ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.set_deal_closed_at_insert();

REVOKE EXECUTE ON FUNCTION public.set_deal_closed_at() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_deal_closed_at_insert() FROM anon, authenticated;