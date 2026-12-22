CREATE OR REPLACE FUNCTION public.evaluate_dlq_alerts(_pending_critical integer DEFAULT 100, _consecutive integer DEFAULT 3, _cooldown_hours integer DEFAULT 6)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_org uuid; v_pc integer; v_cons integer; v_cd integer; v_enabled boolean;
  v_recent integer; v_pending bigint; v_last timestamptz; v_admin uuid;
  v_notified integer; v_alerts integer := 0;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  FOR v_org IN
    SELECT DISTINCT organization_id FROM public.dlq_health_snapshots
    WHERE captured_at >= now() - interval '24 hours'
  LOOP
    SELECT s.pending_critical, s.consecutive, s.cooldown_hours, s.enabled
      INTO v_pc, v_cons, v_cd, v_enabled
      FROM public.dlq_alert_settings s WHERE s.organization_id = v_org;
    v_pc := COALESCE(v_pc, _pending_critical);
    v_cons := COALESCE(v_cons, _consecutive);
    v_cd := COALESCE(v_cd, _cooldown_hours);
    v_enabled := COALESCE(v_enabled, true);
    IF NOT v_enabled THEN CONTINUE; END IF;

    SELECT count(*) FILTER (WHERE pending_items >= GREATEST(v_pc, 1)), max(pending_items)
      INTO v_recent, v_pending
      FROM (
        SELECT pending_items FROM public.dlq_health_snapshots
        WHERE organization_id = v_org ORDER BY captured_at DESC LIMIT GREATEST(v_cons, 1)
      ) s;
    IF v_recent < GREATEST(v_cons, 1) THEN CONTINUE; END IF;

    SELECT max(created_at) INTO v_last FROM public.notifications
    WHERE type = 'system' AND metadata->>'kind' = 'dlq_critical'
      AND (metadata->>'organization_id')::uuid = v_org;
    IF v_last IS NOT NULL AND v_last > now() - make_interval(hours => GREATEST(v_cd, 1)) THEN
      CONTINUE;
    END IF;

    v_notified := 0;
    FOR v_admin IN
      SELECT om.user_id FROM public.organization_members om
      WHERE om.organization_id = v_org AND om.role = 'admin'
    LOOP
      INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata)
      VALUES (v_admin, v_org, 'system', 'DLQ em nivel critico',
        format('Fila DLQ com %s itens pendentes.', v_pending),
        jsonb_build_object(
          'kind', 'dlq_critical', 'organization_id', v_org,
          'pending_items', v_pending, 'consecutive', GREATEST(v_cons, 1)
        ));
      v_notified := v_notified + 1;
      v_alerts := v_alerts + 1;
    END LOOP;

    INSERT INTO public.dlq_alert_history (
      organization_id, pending_items, pending_critical, consecutive, admins_notified
    ) VALUES (v_org, v_pending, v_pc, GREATEST(v_cons, 1), v_notified);
  END LOOP;

  RETURN v_alerts;
END;
$function$
