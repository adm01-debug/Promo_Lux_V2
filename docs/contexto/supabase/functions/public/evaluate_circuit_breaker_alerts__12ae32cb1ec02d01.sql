CREATE OR REPLACE FUNCTION public.evaluate_circuit_breaker_alerts()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_enabled       boolean;
  v_alert_open    boolean;
  v_fc_threshold  integer;
  v_cooldown      integer;
  v_breaker       record;
  v_last_alert    timestamptz;
  v_reason        text;
  v_admin         record;
  v_alerts        integer := 0;
  v_notified      integer;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  SELECT enabled, alert_on_open, failure_count_threshold, cooldown_minutes
    INTO v_enabled, v_alert_open, v_fc_threshold, v_cooldown
  FROM public.circuit_breaker_alert_settings
  WHERE id = true;

  IF NOT COALESCE(v_enabled, true) THEN
    RETURN 0;
  END IF;

  v_alert_open   := COALESCE(v_alert_open, true);
  v_fc_threshold := COALESCE(v_fc_threshold, 3);
  v_cooldown     := COALESCE(v_cooldown, 30);

  FOR v_breaker IN
    SELECT service_name, state, COALESCE(failure_count, 0) AS failure_count
    FROM public.circuit_breakers
  LOOP
    v_reason := NULL;

    IF v_alert_open AND v_breaker.state IN ('open', 'half-open') THEN
      v_reason := CASE v_breaker.state
        WHEN 'open' THEN 'opened'
        ELSE 'half-open'
      END;
    ELSIF v_breaker.failure_count >= v_fc_threshold THEN
      v_reason := 'threshold';
    END IF;

    IF v_reason IS NULL THEN CONTINUE; END IF;

    -- Cooldown por serviço
    SELECT max(triggered_at) INTO v_last_alert
    FROM public.circuit_breaker_alert_history
    WHERE service_name = v_breaker.service_name;

    IF v_last_alert IS NOT NULL
       AND v_last_alert > now() - make_interval(mins => v_cooldown) THEN
      CONTINUE;
    END IF;

    v_notified := 0;
    FOR v_admin IN
      SELECT ur.user_id,
             public.organizacao_para_aviso(ur.user_id) AS organization_id
      FROM public.user_roles ur
      WHERE ur.role = 'admin'
    LOOP
      -- A-032: `notifications.organization_id` e NOT NULL e o padrao
      -- `default_org_for_current_user()` devolve NULL no cron (sem usuario),
      -- entao o INSERT derrubava a rotina inteira e o aviso nunca chegava.
      CONTINUE WHEN v_admin.organization_id IS NULL;
      INSERT INTO public.notifications (type, title, message, metadata, user_id, organization_id)
      VALUES (
        'system',
        'Disjuntor: ' || v_breaker.service_name,
        CASE v_reason
          WHEN 'opened'    THEN 'O disjuntor do serviço ' || v_breaker.service_name || ' foi ABERTO após ' || v_breaker.failure_count || ' falhas consecutivas.'
          WHEN 'half-open' THEN 'O disjuntor do serviço ' || v_breaker.service_name || ' está em MEIO-ABERTO (sonda de recuperação em curso).'
          ELSE                  'O serviço ' || v_breaker.service_name || ' acumulou ' || v_breaker.failure_count || ' falhas (limiar: ' || v_fc_threshold || ').'
        END,
        jsonb_build_object(
          'service_name', v_breaker.service_name,
          'state', v_breaker.state,
          'failure_count', v_breaker.failure_count,
          'reason', v_reason
        ),
        v_admin.user_id,
        v_admin.organization_id
      );
      v_notified := v_notified + 1;
    END LOOP;

    INSERT INTO public.circuit_breaker_alert_history
      (service_name, state, failure_count, reason, admins_notified)
    VALUES
      (v_breaker.service_name, v_breaker.state, v_breaker.failure_count, v_reason, v_notified);

    v_alerts := v_alerts + 1;
  END LOOP;

  RETURN v_alerts;
END;
$function$
