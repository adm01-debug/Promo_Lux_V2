CREATE OR REPLACE FUNCTION public.evaluate_circuit_breaker_alerts()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_enabled boolean; v_alert_open boolean; v_fc_threshold integer; v_cooldown integer;
  v_breaker record; v_last_alert timestamptz; v_reason text; v_admin record; v_alerts integer := 0; v_notified integer;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  SELECT enabled, alert_on_open, failure_count_threshold, cooldown_minutes INTO v_enabled, v_alert_open, v_fc_threshold, v_cooldown FROM public.circuit_breaker_alert_settings WHERE id = true;
  IF NOT COALESCE(v_enabled, true) THEN RETURN 0; END IF;
  v_alert_open := COALESCE(v_alert_open, true); v_fc_threshold := COALESCE(v_fc_threshold, 3); v_cooldown := COALESCE(v_cooldown, 30);
  FOR v_breaker IN SELECT service_name, state, COALESCE(failure_count, 0) AS failure_count FROM public.circuit_breakers LOOP
    v_reason := NULL;
    IF v_alert_open AND v_breaker.state IN ('open', 'half-open') THEN v_reason := CASE v_breaker.state WHEN 'open' THEN 'opened' ELSE 'half-open' END;
    ELSIF v_breaker.failure_count >= v_fc_threshold THEN v_reason := 'threshold'; END IF;
    IF v_reason IS NULL THEN CONTINUE; END IF;
    SELECT max(triggered_at) INTO v_last_alert FROM public.circuit_breaker_alert_history WHERE service_name = v_breaker.service_name;
    IF v_last_alert IS NOT NULL AND v_last_alert > now() - make_interval(mins => v_cooldown) THEN CONTINUE; END IF;
    v_notified := 0;
    FOR v_admin IN SELECT ur.user_id FROM public.user_roles ur WHERE ur.role = 'admin' LOOP
      INSERT INTO public.notifications (type, title, message, metadata, user_id) VALUES ('system', 'Disjuntor: '||v_breaker.service_name, 'Estado: '||v_breaker.state||' ('||v_reason||')', jsonb_build_object('service_name', v_breaker.service_name, 'state', v_breaker.state, 'reason', v_reason), v_admin.user_id);
      v_notified := v_notified + 1;
    END LOOP;
    INSERT INTO public.circuit_breaker_alert_history (service_name, state, failure_count, reason, admins_notified) VALUES (v_breaker.service_name, v_breaker.state, v_breaker.failure_count, v_reason, v_notified);
    v_alerts := v_alerts + 1;
  END LOOP;
  RETURN v_alerts;
END;
$function$
