-- Etapa 162 (achado G34-1): o token de resposta de pesquisa valia para sempre.
--
-- `get_survey_by_token` e `submit_survey_response` continuam como estavam no
-- essencial (escopadas pelo token, sem expor organization_id, com REVOKE antes
-- do GRANT). O que muda:
--   1. `expires_at` — o convite tem prazo. Default de 30 dias para convite novo.
--   2. `attempts`   — teto de acessos por token, para que um token vazado nao
--      sirva de alvo de varredura (cada leitura e cada envio contam 1).
--
-- Links JA distribuidos: o ADD COLUMN ... DEFAULT preenche as linhas
-- existentes com `now() + 30 dias` no instante desta migration, ou seja, todo
-- convite ja enviado ganha 30 dias a partir da aplicacao — nenhum prazo
-- retroage e nenhum link em uso quebra na hora do deploy.

ALTER TABLE public.satisfaction_responses
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days');

ALTER TABLE public.satisfaction_responses
  ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.satisfaction_responses.expires_at IS
  'Etapa 162: prazo do link publico /survey/<token>. Depois disso o token e recusado.';
COMMENT ON COLUMN public.satisfaction_responses.attempts IS
  'Etapa 162: acessos ja gastos pelo token (leitura + envio). Teto de 30 por token.';

-- Leitura publica da pesquisa pelo token. Nao expoe organization_id nem outras
-- respostas: devolve so o necessario para renderizar o formulario.
-- Token vencido, token esgotado ou pesquisa inativa devolvem NULL — a pagina
-- publica (src/pages/SurveyResponse.tsx:63-74) ja trata NULL como "Link
-- invalido ou expirado", entao nao ha mudanca de interface.
CREATE OR REPLACE FUNCTION public.get_survey_by_token(_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_response public.satisfaction_responses%ROWTYPE;
  v_survey public.satisfaction_surveys%ROWTYPE;
BEGIN
  SELECT * INTO v_response
  FROM public.satisfaction_responses
  WHERE token = _token
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- 30 = teto de tentativas por token. Um cliente legitimo abre o link uma ou
  -- duas vezes; quem estiver varrendo para de receber resposta.
  IF v_response.expires_at <= now() OR v_response.attempts >= 30 THEN
    RETURN NULL;
  END IF;

  UPDATE public.satisfaction_responses
  SET attempts = attempts + 1
  WHERE id = v_response.id;

  SELECT * INTO v_survey
  FROM public.satisfaction_surveys
  WHERE id = v_response.survey_id AND active;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'name', v_survey.name,
    'kind', v_survey.kind,
    'question', v_survey.question,
    'scale_max', v_survey.scale_max,
    'answered', v_response.responded_at IS NOT NULL,
    'score', v_response.score,
    'comment', v_response.comment
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_survey_by_token(text) FROM public;
GRANT EXECUTE ON FUNCTION public.get_survey_by_token(text) TO anon;
GRANT EXECUTE ON FUNCTION public.get_survey_by_token(text) TO authenticated;

-- Resposta publica. Idempotente: uma resposta por token, sobrescreve se repetir.
CREATE OR REPLACE FUNCTION public.submit_survey_response(
  _token text,
  _score integer,
  _comment text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_survey public.satisfaction_surveys%ROWTYPE;
  v_response public.satisfaction_responses%ROWTYPE;
BEGIN
  SELECT * INTO v_response
  FROM public.satisfaction_responses
  WHERE token = _token
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'token_invalido' USING ERRCODE = '22023';
  END IF;

  IF v_response.expires_at <= now() THEN
    RAISE EXCEPTION 'token_expirado' USING ERRCODE = '22023';
  END IF;

  IF v_response.attempts >= 30 THEN
    RAISE EXCEPTION 'token_esgotado' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_survey
  FROM public.satisfaction_surveys
  WHERE id = v_response.survey_id AND active;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'pesquisa_inativa' USING ERRCODE = '22023';
  END IF;

  IF _score IS NULL OR _score < 0 OR _score > v_survey.scale_max THEN
    RAISE EXCEPTION 'nota_fora_da_escala' USING ERRCODE = '22023';
  END IF;

  UPDATE public.satisfaction_responses
  SET score = _score,
      comment = NULLIF(btrim(COALESCE(_comment, '')), ''),
      responded_at = now(),
      attempts = attempts + 1
  WHERE id = v_response.id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_survey_response(text, integer, text) FROM public;
GRANT EXECUTE ON FUNCTION public.submit_survey_response(text, integer, text) TO anon;
GRANT EXECUTE ON FUNCTION public.submit_survey_response(text, integer, text) TO authenticated;

COMMENT ON FUNCTION public.get_survey_by_token(text) IS
  'Leitura publica de uma pesquisa pelo token do convite. Recusa token vencido (expires_at) ou esgotado (attempts >= 30).';
COMMENT ON FUNCTION public.submit_survey_response(text, integer, text) IS
  'Resposta publica idempotente por token. Recusa token vencido (expires_at) ou esgotado (attempts >= 30).';
