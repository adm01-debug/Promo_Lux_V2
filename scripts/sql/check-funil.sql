-- =============================================================================
-- Guarda de comportamento — regras do funil e numeros do painel (Q04-J5)
-- =============================================================================
-- Os gatilhos que gravam a data de fechamento, barram transicao invalida e
-- exigem motivo de perda so tinham teste da mensagem na tela. Confere tambem o
-- painel (`get_dashboard_stats`: lixeira e virada do dia em Sao Paulo), a
-- previsao do negocio e a fila de proximas acoes.
--
-- Termina em ROLLBACK. Uso: scripts/check-funil.sh
-- =============================================================================

BEGIN;

-- Sessao em UTC, como no Supabase: e onde um cast de data solto erra o dia.
SET LOCAL timezone = 'UTC';

DO $$
DECLARE
  v_org     uuid := 'a1610000-0000-4000-8000-0000000000aa';
  v_user    uuid := 'a1610000-0000-4000-8000-00000000000a';
  v_aberto  uuid := 'a1610000-0000-4000-8000-0000000000e0';
  v_ganho   uuid := 'a1610000-0000-4000-8000-0000000000e1';
  v_perdido uuid := 'a1610000-0000-4000-8000-0000000000e2';
  v_motivo  uuid := 'a1610000-0000-4000-8000-0000000000f1';
  d_ganha   uuid := 'a1610000-0000-4000-8000-000000000001';
  d_direta  uuid := 'a1610000-0000-4000-8000-000000000002';
  d_perdida uuid := 'a1610000-0000-4000-8000-000000000003';
  d_brl     uuid := 'a1610000-0000-4000-8000-000000000004';
  d_usd     uuid := 'a1610000-0000-4000-8000-000000000005';
  d_lixeira uuid := 'a1610000-0000-4000-8000-000000000006';
  v_meia_noite timestamptz :=
    ((now() AT TIME ZONE 'America/Sao_Paulo')::date::timestamp AT TIME ZONE 'America/Sao_Paulo');
  v_stats jsonb;
  v_prev  record;
  v_fila  text;
  v_data  timestamptz;
BEGIN
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (v_user, 'e161-funil@guard.local', '00000000-0000-0000-0000-000000000000',
          'authenticated', 'authenticated');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (v_org, 'Guard funil', 'guard-funil-e161', v_user);

  INSERT INTO public.deal_stages (id, organization_id, user_id, name, type, probability)
  VALUES (v_aberto, v_org, v_user, 'Proposta', 'open', 50),
         (v_ganho, v_org, v_user, 'Ganho', 'won', 100),
         (v_perdido, v_org, v_user, 'Perdido', 'lost', 0);
  INSERT INTO public.deal_lost_reasons (id, organization_id, user_id, label)
  VALUES (v_motivo, v_org, v_user, 'Preco (guard E161)');

  INSERT INTO public.deals (id, organization_id, user_id, stage_id, title, value, currency, deleted_at)
  VALUES
    (d_ganha,   v_org, v_user, v_aberto, 'vai ganhar', 1000, 'BRL', NULL),
    (d_perdida, v_org, v_user, v_aberto, 'vai perder',  300, 'BRL', NULL),
    (d_brl,     v_org, v_user, v_aberto, 'aberta',     1000, 'BRL', NULL),
    (d_usd,     v_org, v_user, v_aberto, 'aberta usd',  400, 'USD', NULL),
    (d_lixeira, v_org, v_user, v_aberto, 'lixeira',    9999, 'BRL', now());

  -- ---------------------------------------------------------------------
  -- 1. Ganhar grava closed_at (mudando de etapa e nascendo ja ganho)
  -- ---------------------------------------------------------------------
  UPDATE public.deals SET stage_id = v_ganho WHERE id = d_ganha;
  SELECT closed_at INTO v_data FROM public.deals WHERE id = d_ganha;
  IF v_data IS DISTINCT FROM now() THEN
    RAISE EXCEPTION 'FALHOU J5-1a: ganhar o negocio gravou closed_at = %', v_data;
  END IF;

  INSERT INTO public.deals (id, organization_id, user_id, stage_id, title, value, currency)
  VALUES (d_direta, v_org, v_user, v_ganho, 'nasce ganha', 2000, 'BRL');
  SELECT closed_at INTO v_data FROM public.deals WHERE id = d_direta;
  IF v_data IS DISTINCT FROM now() THEN
    RAISE EXCEPTION 'FALHOU J5-1b: negocio criado como ganho ficou com closed_at = %', v_data;
  END IF;

  -- ---------------------------------------------------------------------
  -- 2. Ganho nao volta para etapa aberta
  -- ---------------------------------------------------------------------
  BEGIN
    UPDATE public.deals SET stage_id = v_aberto WHERE id = d_ganha;
    RAISE EXCEPTION 'FALHOU J5-2: negocio ganho voltou para etapa aberta';
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM NOT LIKE '%nao volta para etapa aberta%' THEN RAISE; END IF;
  END;

  -- ---------------------------------------------------------------------
  -- 3. Perder exige motivo, ao mover e ao inserir
  -- ---------------------------------------------------------------------
  BEGIN
    UPDATE public.deals SET stage_id = v_perdido WHERE id = d_perdida;
    RAISE EXCEPTION 'FALHOU J5-3a: perdeu o negocio sem motivo';
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM NOT LIKE '%motivo da perda%' THEN RAISE; END IF;
  END;

  BEGIN
    INSERT INTO public.deals (organization_id, user_id, stage_id, title, value)
    VALUES (v_org, v_user, v_perdido, 'nasce perdida sem motivo', 1);
    RAISE EXCEPTION 'FALHOU J5-3b: inseriu negocio perdido sem motivo';
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM NOT LIKE '%motivo da perda%' THEN RAISE; END IF;
  END;

  UPDATE public.deals SET stage_id = v_perdido, lost_reason_id = v_motivo WHERE id = d_perdida;

  -- ---------------------------------------------------------------------
  -- 4. Painel: lixeira fora e dia virando a meia-noite de Sao Paulo
  -- ---------------------------------------------------------------------
  INSERT INTO public.companies (organization_id, user_id, name, deleted_at)
  VALUES (v_org, v_user, 'Empresa viva', NULL),
         (v_org, v_user, 'Empresa na lixeira', now());
  INSERT INTO public.scrape_jobs (organization_id, user_id, name, status, created_at)
  VALUES (v_org, v_user, 'hoje 00:00', 'completed', v_meia_noite),
         (v_org, v_user, 'ontem 23:59', 'completed', v_meia_noite - interval '1 second');

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);

  v_stats := public.get_dashboard_stats(v_org);
  IF (v_stats ->> 'totalDeals')::int IS DISTINCT FROM 5
     OR (v_stats ->> 'dealsValue')::numeric IS DISTINCT FROM 4700
     OR v_stats -> 'dealsValueByCurrency' IS DISTINCT FROM
        '[{"currency":"BRL","total":4300},{"currency":"USD","total":400}]'::jsonb
     OR (v_stats ->> 'totalCompanies')::int IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'FALHOU J5-4a: painel contou a lixeira ou somou errado: %', v_stats;
  END IF;
  IF (v_stats ->> 'todayScrapeJobs')::int IS DISTINCT FROM 1
     OR (v_stats ->> 'totalScrapeJobs')::int IS DISTINCT FROM 2 THEN
    RAISE EXCEPTION 'FALHOU J5-4b: "jobs de hoje" nao virou a meia-noite de Sao Paulo: % de %',
      v_stats ->> 'todayScrapeJobs', v_stats ->> 'totalScrapeJobs';
  END IF;

  -- ---------------------------------------------------------------------
  -- 5. Previsao: etapa 50%, +8 (mexido ha <= 3 dias), -5 (sem atividade) = 53
  -- ---------------------------------------------------------------------
  SELECT * INTO v_prev FROM public.compute_deal_prediction(d_brl);
  IF v_prev.win_probability IS DISTINCT FROM 53
     OR v_prev.weighted_value IS DISTINCT FROM 530
     OR v_prev.predicted_close_date IS NULL THEN
    RAISE EXCEPTION 'FALHOU J5-5: previsao devolveu %', v_prev;
  END IF;

  -- ---------------------------------------------------------------------
  -- 6. Proximas acoes: so os negocios abertos e fora da lixeira
  -- ---------------------------------------------------------------------
  PERFORM public.refresh_next_best_actions(v_org);
  SELECT string_agg(a.deal_title || '=' || a.action_type, ', ' ORDER BY a.deal_title) INTO v_fila
    FROM public.list_next_best_actions(v_org) a;
  IF v_fila IS DISTINCT FROM 'aberta=reengage, aberta usd=reengage' THEN
    RAISE EXCEPTION 'FALHOU J5-6: fila de proximas acoes = %', coalesce(v_fila, '<vazia>');
  END IF;

  RAISE NOTICE 'OK: fechamento, transicao, motivo de perda, painel, previsao e proximas acoes';
END;
$$;

ROLLBACK;
