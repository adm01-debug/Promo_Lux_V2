CREATE OR REPLACE FUNCTION public.submit_survey_response(_token text, _score integer, _comment text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
