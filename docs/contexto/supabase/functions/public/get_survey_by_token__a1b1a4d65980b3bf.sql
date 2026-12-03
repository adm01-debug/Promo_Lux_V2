CREATE OR REPLACE FUNCTION public.get_survey_by_token(_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
