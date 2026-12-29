-- =============================================================================
-- Guarda de comportamento — calculo de metas e do ranking (A-125)
-- =============================================================================
-- So existia teste da mensagem de erro ao criar meta: nenhum conferia o numero.
-- Semeia 2 vendedores, BRL e USD, 1 negocio perdido, 1 na lixeira, negocios
-- fora do periodo e metas mensal e trimestral; compara `achieved`, `pct`, a
-- quebra por moeda e as linhas de `org_leaderboard`.
--
-- Congela o comportamento atual: `achieved`/`won_value` somam as moedas sem
-- converter; a verdade por moeda esta em `*_by_currency`. Datas fixas em 2030:
-- o resultado nao depende do dia em que o guard roda.
--
-- Termina em ROLLBACK. Uso: scripts/check-metas-ranking.sh
-- =============================================================================

BEGIN;

SET LOCAL timezone = 'UTC';

DO $$
DECLARE
  v_org     uuid := 'a1250000-0000-4000-8000-0000000000aa';
  v_ana     uuid := 'a1250000-0000-4000-8000-00000000000a';
  v_bia     uuid := 'a1250000-0000-4000-8000-00000000000b';
  v_ganho   uuid := 'a1250000-0000-4000-8000-0000000000e1';
  v_perdido uuid := 'a1250000-0000-4000-8000-0000000000e2';
  v_motivo  uuid := 'a1250000-0000-4000-8000-0000000000f1';
  v_erros   text;
BEGIN
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  INSERT INTO auth.users (id, email, instance_id, aud, role)
  SELECT u, 'a125-' || u || '@guard.local', '00000000-0000-0000-0000-000000000000',
         'authenticated', 'authenticated'
    FROM unnest(ARRAY[v_ana, v_bia]) u;
  -- O dono entra como membro pelo gatilho handle_new_organization.
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (v_org, 'Guard metas', 'guard-metas-a125', v_ana);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (v_org, v_bia, 'sdr');

  INSERT INTO public.deal_stages (id, organization_id, user_id, name, type)
  VALUES (v_ganho, v_org, v_ana, 'Ganho', 'won'),
         (v_perdido, v_org, v_ana, 'Perdido', 'lost');
  INSERT INTO public.deal_lost_reasons (id, organization_id, user_id, label)
  VALUES (v_motivo, v_org, v_ana, 'Preco (guard A-125)');

  INSERT INTO public.deals
    (organization_id, user_id, stage_id, title, value, currency, closed_at, deleted_at, lost_reason_id)
  VALUES
    (v_org, v_ana, v_ganho, 'ana jan',  1000, 'BRL', '2030-01-15 12:00+00', NULL, NULL),
    (v_org, v_ana, v_ganho, 'ana fev',  2000, 'BRL', '2030-02-10 12:00+00', NULL, NULL),
    (v_org, v_ana, v_ganho, 'ana usd',   500, 'USD', '2030-02-20 12:00+00', NULL, NULL),
    (v_org, v_bia, v_ganho, 'bia fev',  4000, 'BRL', '2030-02-05 12:00+00', NULL, NULL),
    (v_org, v_bia, v_ganho, 'bia usd',   300, 'USD', '2030-03-10 12:00+00', NULL, NULL),
    -- Nada abaixo pode entrar nas metas.
    (v_org, v_ana, v_perdido, 'perdido',  9000, 'BRL', '2030-02-12 12:00+00', NULL, v_motivo),
    (v_org, v_bia, v_ganho,   'lixeira',  7000, 'BRL', '2030-02-15 12:00+00', now(), NULL),
    (v_org, v_ana, v_ganho,   'antes',    8000, 'BRL', '2029-12-31 12:00+00', NULL, NULL),
    (v_org, v_ana, v_ganho,   'depois',   8000, 'BRL', '2030-04-01 12:00+00', NULL, NULL);

  -- Metas mensal (fev) e trimestral (1o tri), por vendedor e da equipe (dono nulo).
  INSERT INTO public.sales_goals
    (organization_id, user_id, created_by, owner_id, period, period_start, metric, target)
  SELECT v_org, v_ana, v_ana, d.dono, p.period, p.inicio::date, m.metric, m.target
    FROM (VALUES (v_ana), (v_bia), (NULL::uuid)) AS d(dono),
         (VALUES ('month', '2030-02-01'), ('quarter', '2030-01-01')) AS p(period, inicio),
         (VALUES ('won_value', 10000), ('won_deals', 8)) AS m(metric, target);

  -- As visoes so mostram linhas da organizacao de quem pergunta.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);

  WITH esperado(owner_id, period, metric, achieved, pct, por_moeda) AS (
    VALUES
      (v_ana, 'month', 'won_value', 2500, 25.0,
        '[{"currency":"BRL","total":2000},{"currency":"USD","total":500}]'::jsonb),
      (v_bia, 'month', 'won_value', 4000, 40.0, '[{"currency":"BRL","total":4000}]'::jsonb),
      (NULL::uuid, 'month', 'won_value', 6500, 65.0,
        '[{"currency":"BRL","total":6000},{"currency":"USD","total":500}]'::jsonb),
      (v_ana, 'quarter', 'won_value', 3500, 35.0,
        '[{"currency":"BRL","total":3000},{"currency":"USD","total":500}]'::jsonb),
      (v_bia, 'quarter', 'won_value', 4300, 43.0,
        '[{"currency":"BRL","total":4000},{"currency":"USD","total":300}]'::jsonb),
      (NULL::uuid, 'quarter', 'won_value', 7800, 78.0,
        '[{"currency":"BRL","total":7000},{"currency":"USD","total":800}]'::jsonb),
      (v_ana, 'month', 'won_deals', 2, 25.0, '[]'::jsonb),
      (v_bia, 'month', 'won_deals', 1, 12.5, '[]'::jsonb),
      (NULL::uuid, 'month', 'won_deals', 3, 37.5, '[]'::jsonb),
      (v_ana, 'quarter', 'won_deals', 3, 37.5, '[]'::jsonb),
      (v_bia, 'quarter', 'won_deals', 2, 25.0, '[]'::jsonb),
      (NULL::uuid, 'quarter', 'won_deals', 5, 62.5, '[]'::jsonb)
  ), obtido AS (
    SELECT owner_id, period, metric, achieved, pct, achieved_by_currency AS por_moeda
      FROM public.sales_goals_detailed
     WHERE organization_id = v_org
  ), difere AS (
    (SELECT 'esperado' AS lado, * FROM (SELECT * FROM esperado EXCEPT ALL SELECT * FROM obtido) e)
    UNION ALL
    (SELECT 'obtido' AS lado, * FROM (SELECT * FROM obtido EXCEPT ALL SELECT * FROM esperado) o)
  )
  SELECT string_agg(difere::text, E'\n' ORDER BY period, metric, owner_id, lado) INTO v_erros FROM difere;

  IF v_erros IS NOT NULL THEN
    RAISE EXCEPTION E'FALHOU A-125 (metas): (lado, dono, periodo, metrica, realizado, pct, por moeda)\n%', v_erros;
  END IF;

  WITH esperado(user_id, month_start, won_deals, won_value, por_moeda) AS (
    VALUES
      (v_ana, '2030-01-01'::date, 1, 1000, '[{"currency":"BRL","total":1000}]'::jsonb),
      (v_bia, '2030-01-01'::date, 0, 0,    '[]'::jsonb),
      (v_ana, '2030-02-01'::date, 2, 2500,
        '[{"currency":"BRL","total":2000},{"currency":"USD","total":500}]'::jsonb),
      (v_bia, '2030-02-01'::date, 1, 4000, '[{"currency":"BRL","total":4000}]'::jsonb),
      (v_ana, '2030-03-01'::date, 0, 0,    '[]'::jsonb),
      (v_bia, '2030-03-01'::date, 1, 300,  '[{"currency":"USD","total":300}]'::jsonb)
  ), obtido AS (
    SELECT user_id, month_start, won_deals, won_value, won_value_by_currency AS por_moeda
      FROM public.org_leaderboard
     WHERE organization_id = v_org
       AND month_start BETWEEN '2030-01-01' AND '2030-03-01'
  ), difere AS (
    (SELECT 'esperado' AS lado, * FROM (SELECT * FROM esperado EXCEPT ALL SELECT * FROM obtido) e)
    UNION ALL
    (SELECT 'obtido' AS lado, * FROM (SELECT * FROM obtido EXCEPT ALL SELECT * FROM esperado) o)
  )
  SELECT string_agg(difere::text, E'\n' ORDER BY month_start, user_id, lado) INTO v_erros FROM difere;

  IF v_erros IS NOT NULL THEN
    RAISE EXCEPTION E'FALHOU A-125 (ranking): (lado, vendedor, mes, ganhos, receita, por moeda)\n%', v_erros;
  END IF;

  RAISE NOTICE 'OK: metas e ranking calculam mes, trimestre, moeda, perdido e lixeira';
END;
$$;

ROLLBACK;
