-- ---------------------------------------------------------------------------
-- ETAPA 232 (achado G18-2): teto de requisicoes nas funcoes pagas sem nenhum
-- ---------------------------------------------------------------------------
-- `ai-agent`, `web-scrape-extract`, `gmaps-places-search` e `web-scrape-enqueue`
-- chamam provedor pago (Lovable AI Gateway, Google Places) ou enfileiram
-- trabalho pago sem limite algum: um laco de repeticao no cliente vira fatura.
-- A quinta funcao do achado, `instagram-enqueue`, fica para outra janela (outro
-- agente esta no arquivo nesta sessao).
--
-- O contador existente (`api_org_rate_limits`, etapa 039) e exclusivo da API
-- publica: a chave dele e so a organizacao e a janela, e quem o incrementa e
-- `authenticate_api_key`, no mesmo statement da autenticacao por X-API-Key.
-- Estas funcoes sao chamadas com JWT de usuario e precisam de um teto POR
-- FUNCAO -- somar o chat de IA com a raspagem no mesmo balde faria um limite
-- apertar o outro. Dai uma tabela com `function_name` na chave.
--
-- Escopo do contador: a organizacao, que e quem paga (o que a etapa pede).
-- `scope_kind = 'user'` existe porque `ai-agent` nao resolve organizacao em
-- nenhum ponto do fluxo (so `user_id`); contar por usuario ali ainda poe um
-- teto no gasto, e e honesto sobre o que esta sendo contado. Por isso
-- `scope_id` e polimorfico e nao tem FK.
--
-- Fecha-se fechado: sem decisao da RPC a funcao recusa a chamada paga
-- (`supabase/functions/_shared/org-function-rate-limit.ts`), mesma regra das
-- etapas 038 e 231.
--
-- Limpeza: sem cron. A propria RPC apaga as janelas do escopo com mais de 7
-- dias quando abre uma janela nova -- o volume e de uma linha por
-- (funcao, escopo, hora), e uma funcao de expurgo que ninguem agenda seria
-- codigo morto.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.org_function_rate_limits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  function_name TEXT NOT NULL,
  scope_kind TEXT NOT NULL CHECK (scope_kind IN ('organization', 'user')),
  scope_id UUID NOT NULL,
  window_start TIMESTAMPTZ NOT NULL DEFAULT date_trunc('hour', now()),
  count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT org_function_rate_limits_window_key
    UNIQUE (function_name, scope_kind, scope_id, window_start)
);

COMMENT ON TABLE public.org_function_rate_limits IS
  'Etapa 232: contador de requisicoes por (funcao, escopo, hora) das edge functions pagas. Escrito e lido so pela service_role.';

-- O Supabase concede privilegios a anon/authenticated por default privileges em
-- toda tabela nova em public; sem policy eles nao veem linha, mas a tabela fica
-- fechada de fato (mesmo tratamento da 20261126120000).
REVOKE ALL ON public.org_function_rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.org_function_rate_limits TO service_role;

ALTER TABLE public.org_function_rate_limits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_full_org_function_rate_limits" ON public.org_function_rate_limits;
CREATE POLICY "service_role_full_org_function_rate_limits"
ON public.org_function_rate_limits FOR ALL TO service_role
USING (true) WITH CHECK (true);

DROP TRIGGER IF EXISTS trg_org_function_rate_limits_updated_at ON public.org_function_rate_limits;
CREATE TRIGGER trg_org_function_rate_limits_updated_at
BEFORE UPDATE ON public.org_function_rate_limits
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Conta e decide no MESMO statement: duas chamadas simultaneas nao conseguem
-- ler o mesmo valor e passar as duas (o ON CONFLICT serializa a linha).
CREATE OR REPLACE FUNCTION public.check_org_function_rate_limit(
  _function_name TEXT,
  _scope_kind TEXT,
  _scope_id UUID,
  _limit INTEGER
) RETURNS TABLE(
  allowed BOOLEAN,
  current_count INTEGER,
  reset_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_window TIMESTAMPTZ := date_trunc('hour', now());
  v_count  INTEGER;
BEGIN
  IF _function_name IS NULL OR _scope_id IS NULL OR _limit IS NULL OR _limit < 1 THEN
    RAISE EXCEPTION 'check_org_function_rate_limit: argumentos obrigatorios ausentes';
  END IF;

  IF _scope_kind NOT IN ('organization', 'user') THEN
    RAISE EXCEPTION 'check_org_function_rate_limit: scope_kind invalido: %', _scope_kind;
  END IF;

  INSERT INTO public.org_function_rate_limits (function_name, scope_kind, scope_id, window_start, count)
  VALUES (_function_name, _scope_kind, _scope_id, v_window, 1)
  ON CONFLICT ON CONSTRAINT org_function_rate_limits_window_key
  DO UPDATE SET count = public.org_function_rate_limits.count + 1, updated_at = now()
  RETURNING public.org_function_rate_limits.count INTO v_count;

  -- Janela nova: aproveita para apagar o historico velho deste escopo.
  IF v_count = 1 THEN
    DELETE FROM public.org_function_rate_limits
     WHERE function_name = _function_name
       AND scope_kind = _scope_kind
       AND scope_id = _scope_id
       AND window_start < v_window - interval '7 days';
  END IF;

  RETURN QUERY SELECT (v_count <= _limit)::boolean, v_count, (v_window + interval '1 hour');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_org_function_rate_limit(TEXT, TEXT, UUID, INTEGER) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.check_org_function_rate_limit(TEXT, TEXT, UUID, INTEGER) TO service_role;

-- Reverter:
--   DROP FUNCTION public.check_org_function_rate_limit(TEXT, TEXT, UUID, INTEGER);
--   DROP TABLE public.org_function_rate_limits;
