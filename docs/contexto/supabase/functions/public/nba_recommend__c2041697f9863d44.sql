CREATE OR REPLACE FUNCTION public.nba_recommend(_days_since integer, _win_prob integer, _has_email boolean, _has_phone boolean, _has_linkedin boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_action text;
  v_channel text;
  v_priority integer;
  v_reason text;
BEGIN
  IF _has_email IS NULL AND _has_phone IS NULL AND _has_linkedin IS NULL THEN
    _has_email := false; _has_phone := false; _has_linkedin := false;
  END IF;

  -- Canal: quanto mais quente o deal, mais direto o canal.
  IF coalesce(_win_prob, 0) >= 60 AND coalesce(_has_phone, false) THEN
    v_channel := 'phone';
  ELSIF coalesce(_has_email, false) THEN
    v_channel := 'email';
  ELSIF coalesce(_has_linkedin, false) THEN
    v_channel := 'linkedin';
  ELSIF coalesce(_has_phone, false) THEN
    v_channel := 'phone';
  ELSE
    v_channel := 'email';
  END IF;

  -- Acao: ordenada por urgencia (tempo parado) e depois por temperatura.
  IF _days_since IS NULL THEN
    v_action := 'reengage';
    v_reason := 'Deal sem nenhuma atividade registrada - iniciar contato';
  ELSIF _days_since >= 21 THEN
    v_action := 'reengage';
    v_reason := format('Sem contato ha %s dias - risco alto de esfriar', _days_since);
  ELSIF coalesce(_win_prob, 0) >= 75 AND _days_since <= 7 THEN
    v_action := 'close';
    v_reason := format('Probabilidade de ganho em %s%% e contato recente - pedir fechamento', coalesce(_win_prob, 0));
  ELSIF coalesce(_win_prob, 0) >= 60 THEN
    v_action := 'proposal';
    v_reason := format('Probabilidade de ganho em %s%% - enviar/retomar proposta', coalesce(_win_prob, 0));
  ELSIF _days_since >= 10 THEN
    v_action := 'follow_up';
    v_reason := format('Sem contato ha %s dias - retomar conversa', _days_since);
  ELSIF v_channel = 'phone' THEN
    v_action := 'call';
    v_reason := 'Contato engajado com telefone disponivel - ligar';
  ELSE
    v_action := 'email';
    v_reason := 'Manter cadencia com mensagem personalizada';
  END IF;

  -- Prioridade: tempo parado domina, temperatura pondera.
  v_priority := least(100, greatest(0,
      coalesce(_days_since, 30) * 2 + coalesce(_win_prob, 0) / 2
  ));

  RETURN jsonb_build_object(
    'action_type', v_action,
    'channel', v_channel,
    'priority', v_priority,
    'reason', v_reason
  );
END;
$function$
