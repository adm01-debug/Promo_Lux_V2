CREATE OR REPLACE FUNCTION public.evaluate_vault_cookie_alerts()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  triggered integer := 0; snap record; v_severity text; v_reason text; v_message text;
  v_cooldown interval := interval '24 hours';
BEGIN
  FOR snap IN SELECT DISTINCT ON (servico) servico, is_healthy, expires_at, days_until_expiry, vault_available, error_message, checked_at FROM public.vault_cookie_snapshots WHERE checked_at > now() - interval '2 hours' ORDER BY servico, checked_at DESC LOOP
    v_severity := NULL; v_reason := NULL;
    IF snap.vault_available IS FALSE THEN v_severity := 'critical'; v_reason := 'vault_unavailable'; v_message := format('Vault indisponível: %s', COALESCE(snap.error_message, 'sem detalhes'));
    ELSIF snap.is_healthy IS FALSE THEN v_severity := 'critical'; v_reason := 'unhealthy'; v_message := format('Cookie %s não saudável', snap.servico);
    ELSIF snap.days_until_expiry IS NOT NULL AND snap.days_until_expiry <= 0 THEN v_severity := 'critical'; v_reason := 'expired'; v_message := format('Cookie %s EXPIRADO', snap.servico);
    ELSIF snap.days_until_expiry IS NOT NULL AND snap.days_until_expiry <= 2 THEN v_severity := 'critical'; v_reason := 'expiring_critical'; v_message := format('Cookie %s expira em %s dia(s)', snap.servico, snap.days_until_expiry);
    ELSIF snap.days_until_expiry IS NOT NULL AND snap.days_until_expiry <= 7 THEN v_severity := 'warning'; v_reason := 'expiring_warning'; v_message := format('Cookie %s expira em %s dias', snap.servico, snap.days_until_expiry);
    END IF;
    IF v_severity IS NULL THEN CONTINUE; END IF;
    IF EXISTS (SELECT 1 FROM public.vault_cookie_alert_history WHERE servico = snap.servico AND severity = v_severity AND reason = v_reason AND triggered_at > now() - v_cooldown) THEN CONTINUE; END IF;
    INSERT INTO public.vault_cookie_alert_history (servico, severity, reason, days_until_expiry) VALUES (snap.servico, v_severity, v_reason, snap.days_until_expiry);
    triggered := triggered + 1;
  END LOOP;
  RETURN triggered;
END;
$function$
