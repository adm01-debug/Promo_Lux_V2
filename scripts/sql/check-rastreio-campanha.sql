-- =============================================================================
-- Guarda de comportamento — abertura de e-mail e fim de campanha (E168, Q04-J6)
-- =============================================================================
-- Roda dentro de uma transacao que termina em ROLLBACK: nada fica no banco.
-- =============================================================================
\set ON_ERROR_STOP on
BEGIN;

DO $$
DECLARE
  v_org   UUID := 'e1680000-0000-4000-8000-0000000000aa';
  v_user  UUID := 'e1680000-0000-4000-8000-00000000e168';
  v_camp  UUID := gen_random_uuid();
  v_dest  UUID := gen_random_uuid();
  v_n     INT;
  v_abertas INT;
  v_barrou BOOLEAN := false;
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (v_user, 'qa-rastreio@exemplo.com', '00000000-0000-0000-0000-000000000000',
          'authenticated', 'authenticated');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (v_org, 'QA Rastreio', 'qa-rastreio', v_user);
  INSERT INTO public.campaigns (id, organization_id, user_id, name, status)
  VALUES (v_camp, v_org, v_user, 'guarda e168', 'active');
  INSERT INTO public.campaign_recipients (id, organization_id, user_id, campaign_id, email, status)
  VALUES (v_dest, v_org, v_user, v_camp, 'destino@exemplo.com', 'sent');

  -- 1) abrir duas vezes: uma abertura unica na campanha, duas no destinatario
  PERFORM public.record_campaign_event(v_dest, 'open', NULL, NULL, NULL);
  PERFORM public.record_campaign_event(v_dest, 'open', NULL, NULL, NULL);
  SELECT c.opened INTO v_abertas FROM public.campaigns c WHERE c.id = v_camp;
  SELECT r.open_count INTO v_n FROM public.campaign_recipients r WHERE r.id = v_dest;
  IF v_abertas <> 1 OR v_n <> 2 THEN
    RAISE EXCEPTION 'FALHOU 1: esperado opened=1 e open_count=2 (opened=%, open_count=%)', v_abertas, v_n;
  END IF;

  -- 2) campanha concluida e terminal
  UPDATE public.campaigns SET status = 'completed' WHERE id = v_camp;
  BEGIN
    UPDATE public.campaigns SET status = 'active' WHERE id = v_camp;
  EXCEPTION WHEN check_violation THEN
    v_barrou := true;
  END;
  IF NOT v_barrou THEN
    RAISE EXCEPTION 'FALHOU 2: campanha concluida voltou a ativa';
  END IF;

  RAISE NOTICE 'OK: abertura repetida nao infla a campanha e concluida nao volta.';
END;
$$;

ROLLBACK;
