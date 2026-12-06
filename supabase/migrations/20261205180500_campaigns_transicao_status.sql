-- Etapa 108 / achado G29-2: transicao de campanha passa a valer no banco.
--
-- O front (`src/lib/campaigns.ts`) ja recusa sair de "completed", mas a regra
-- morava so' la': qualquer caminho que escrevesse direto na tabela -- API
-- publica com service_role, edge function, SQL manual -- colocava uma campanha
-- concluida de volta em "active" e o disparo recomecava sobre a base inteira.
--
-- Mesma tabela de transicoes do front:
--   draft -> active
--   paused -> active
--   active -> paused | completed
--   completed -> (terminal)
--
-- "archived", que o enum conhece, continua livre: e' o destino de quem quer
-- tirar a campanha da lista, nao um reinicio de disparo.

CREATE OR REPLACE FUNCTION public.campaigns_status_transicao_valida()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_de text := OLD.status::text;
  v_para text := NEW.status::text;
  v_ok boolean;
BEGIN
  -- Sem mudanca de status, nada a validar.
  IF v_de IS NOT DISTINCT FROM v_para THEN
    RETURN NEW;
  END IF;

  -- "archived" e' sempre permitido (sair da lista nao redispara nada).
  IF v_para = 'archived' THEN
    RETURN NEW;
  END IF;

  v_ok := CASE v_de
    WHEN 'draft'     THEN v_para IN ('active')
    WHEN 'paused'    THEN v_para IN ('active')
    WHEN 'active'    THEN v_para IN ('paused', 'completed')
    WHEN 'completed' THEN false
    WHEN 'archived'  THEN false
    -- Valor desconhecido (heranca): nao bloqueia correcao manual.
    ELSE true
  END;

  IF NOT v_ok THEN
    RAISE EXCEPTION
      'transicao_invalida: campanha em % nao pode ir para %. Para disparar de novo, duplique a campanha.',
      v_de, v_para
      USING ERRCODE = 'check_violation',
            HINT = 'Campanha concluida e terminal; duplique a campanha para redisparar.';
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.campaigns_status_transicao_valida() IS
  'Etapa 108 (G29-2): impede transicao de campanha que reiniciaria disparo. Espelha src/lib/campaigns.ts.';

-- Funcao de gatilho nao precisa de EXECUTE de ninguem e nasce executavel por
-- PUBLIC; fechada no mesmo padrao das outras funcoes de trigger do repo.
REVOKE ALL ON FUNCTION public.campaigns_status_transicao_valida() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_campaigns_status_transicao ON public.campaigns;
CREATE TRIGGER trg_campaigns_status_transicao
  BEFORE UPDATE OF status ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.campaigns_status_transicao_valida();