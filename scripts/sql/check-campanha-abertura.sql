-- =============================================================================
-- Guarda de comportamento — abertura unica e transicao de campanha (E168)
-- =============================================================================
-- Duas regras foram para o banco e nenhuma tinha prova:
--
--  1. Etapa 163: `campaigns.opened` conta DESTINATARIO QUE ABRIU (abertura
--     unica); `open_count` conta as repeticoes. Antes, um email reaberto dez
--     vezes inflava a taxa em dez e a decisao de "qual campanha funciona" usava
--     numero falso.
--  2. Etapa 108: campanha concluida e terminal. Sem o gatilho, qualquer caminho
--     com service_role colocava a campanha de volta em "active" e o disparo
--     recomecava sobre a base inteira.
--
-- Termina em ROLLBACK. Uso: scripts/check-campanha-abertura.sh
-- =============================================================================

BEGIN;

SET LOCAL timezone = 'UTC';

DO $$
DECLARE
  v_org       uuid := 'e1680000-0000-4000-8000-0000000000aa';
  v_dono      uuid := 'e1680000-0000-4000-8000-000000000001';
  v_campanha  uuid := 'e1680000-0000-4000-8000-0000000000b1';
  v_campanha2 uuid := 'e1680000-0000-4000-8000-0000000000b2';
  v_destino   uuid := 'e1680000-0000-4000-8000-0000000000c1';
  v_abertos   int;
  v_cont      int;
  v_erros     text[] := ARRAY[]::text[];
BEGIN
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (v_dono, 'e168-dono@guard.local', '00000000-0000-0000-0000-000000000000',
          'authenticated', 'authenticated');

  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (v_org, 'Guard E168', 'guard-e168', v_dono);

  INSERT INTO public.campaigns (id, organization_id, user_id, name, status)
  VALUES (v_campanha, v_org, v_dono, 'Guard abertura', 'active'),
         (v_campanha2, v_org, v_dono, 'Guard concluida', 'completed');

  INSERT INTO public.campaign_recipients (id, organization_id, campaign_id, email, status)
  VALUES (v_destino, v_org, v_campanha, 'destino@guard.local', 'sent');

  -- (1) Mesma pessoa abre duas vezes.
  PERFORM public.record_campaign_event(v_destino, 'open', NULL, '127.0.0.1', 'guard');
  PERFORM public.record_campaign_event(v_destino, 'open', NULL, '127.0.0.1', 'guard');

  SELECT opened INTO v_abertos FROM public.campaigns WHERE id = v_campanha;
  IF v_abertos <> 1 THEN
    v_erros := v_erros || format('campaigns.opened = %s apos 2 aberturas (esperado 1)', v_abertos);
  END IF;

  SELECT open_count INTO v_cont FROM public.campaign_recipients WHERE id = v_destino;
  IF v_cont <> 2 THEN
    v_erros := v_erros || format('open_count = %s apos 2 aberturas (esperado 2)', v_cont);
  END IF;

  -- (2) Terceira abertura continua nao inflando a campanha.
  PERFORM public.record_campaign_event(v_destino, 'open', NULL, '127.0.0.1', 'guard');
  SELECT opened INTO v_abertos FROM public.campaigns WHERE id = v_campanha;
  IF v_abertos <> 1 THEN
    v_erros := v_erros || format('campaigns.opened = %s apos 3 aberturas (esperado 1)', v_abertos);
  END IF;

  -- (3) Concluida nao volta para ativa.
  BEGIN
    UPDATE public.campaigns SET status = 'active' WHERE id = v_campanha2;
    v_erros := v_erros || 'o banco aceitou completed -> active (disparo recomecaria)'::text;
  EXCEPTION WHEN check_violation THEN
    NULL; -- esperado
  WHEN others THEN
    v_erros := v_erros || format('erro inesperado em completed -> active: %s', SQLERRM);
  END;

  -- (4) completed -> archived continua permitido (sair da lista nao redispara).
  UPDATE public.campaigns SET status = 'archived' WHERE id = v_campanha2;
  IF NOT EXISTS (SELECT 1 FROM public.campaigns WHERE id = v_campanha2 AND status = 'archived') THEN
    v_erros := v_erros || 'completed -> archived foi recusado'::text;
  END IF;

  -- (5) active -> paused -> active continua permitido (pausa nao e terminal).
  UPDATE public.campaigns SET status = 'paused' WHERE id = v_campanha;
  UPDATE public.campaigns SET status = 'active' WHERE id = v_campanha;
  IF NOT EXISTS (SELECT 1 FROM public.campaigns WHERE id = v_campanha AND status = 'active') THEN
    v_erros := v_erros || 'pausar e retomar a campanha deixou de funcionar'::text;
  END IF;

  IF array_length(v_erros, 1) > 0 THEN
    RAISE EXCEPTION 'Abertura unica / transicao de campanha (E168): %', array_to_string(v_erros, ' | ');
  END IF;
END $$;

ROLLBACK;