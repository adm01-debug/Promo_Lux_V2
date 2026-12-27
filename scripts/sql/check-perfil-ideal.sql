-- =============================================================================
-- Guarda de comportamento — perfil ideal e lead qualificado (E167, Q04-J4)
-- =============================================================================
-- Roda dentro de uma transacao que termina em ROLLBACK: nada fica no banco.
-- =============================================================================
\set ON_ERROR_STOP on
BEGIN;

DO $$
DECLARE
  v_org    UUID := 'e1670000-0000-4000-8000-0000000000aa';
  v_user   UUID := 'e1670000-0000-4000-8000-00000000e167';
  v_p1     UUID := gen_random_uuid();
  v_p2     UUID := gen_random_uuid();
  v_limite INT := public.ipc_qualified_threshold();
  v_ativos UUID[];
  v_n      INT;
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (v_user, 'qa-perfil-ideal@exemplo.com', '00000000-0000-0000-0000-000000000000',
          'authenticated', 'authenticated');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (v_org, 'QA Perfil Ideal', 'qa-perfil-ideal', v_user);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (v_org, v_user, 'admin')
  ON CONFLICT DO NOTHING;

  -- 1) criar o segundo perfil ativo desativa o primeiro
  INSERT INTO public.ipc_config (id, organization_id, user_id, name, is_active)
  VALUES (v_p1, v_org, v_user, 'primeiro', true);
  INSERT INTO public.ipc_config (id, organization_id, user_id, name, is_active)
  VALUES (v_p2, v_org, v_user, 'segundo', true);

  SELECT array_agg(id) INTO v_ativos FROM public.ipc_config
   WHERE organization_id = v_org AND is_active;
  IF v_ativos IS DISTINCT FROM ARRAY[v_p2] THEN
    RAISE EXCEPTION 'FALHOU 1: deveria sobrar so o segundo perfil ativo (ativos=%)', v_ativos;
  END IF;

  -- 2) ativar de novo o primeiro (outra aba): o ultimo grava
  UPDATE public.ipc_config SET is_active = true WHERE id = v_p1;
  SELECT array_agg(id) INTO v_ativos FROM public.ipc_config
   WHERE organization_id = v_org AND is_active;
  IF v_ativos IS DISTINCT FROM ARRAY[v_p1] THEN
    RAISE EXCEPTION 'FALHOU 2: deveria sobrar so o primeiro perfil ativo (ativos=%)', v_ativos;
  END IF;

  -- 3) o painel conta como qualificado exatamente a partir do limite da funcao
  INSERT INTO public.companies (organization_id, user_id, name, ipc_score)
  VALUES (v_org, v_user, 'no limite', v_limite),
         (v_org, v_user, 'um abaixo', v_limite - 1);
  PERFORM set_config('request.jwt.claims',
                     json_build_object('sub', v_user, 'role', 'authenticated')::text, true);
  v_n := (public.get_dashboard_stats(v_org)->>'qualifiedCompanies')::INT;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 3: painel contou % qualificadas; com o limite % deveria ser 1', v_n, v_limite;
  END IF;

  -- 4) o front usa 60 (src/components/lux/company-filters-utils.ts)
  IF v_limite <> 60 THEN
    RAISE EXCEPTION 'FALHOU 4: ipc_qualified_threshold() = %, o front usa 60', v_limite;
  END IF;

  RAISE NOTICE 'OK: um perfil ativo por organizacao e qualificado a partir de %.', v_limite;
END;
$$;

ROLLBACK;
