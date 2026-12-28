-- =============================================================================
-- Guarda de comportamento — perfil de cliente ideal e nota de qualificacao (E167)
-- =============================================================================
-- A regra "um perfil ativo por organizacao" mora no banco (etapa 194:
-- indice parcial + gatilho BEFORE), mas nada provava que ela funciona: bastava
-- alguem remover o gatilho numa migration de limpeza (ja aconteceu com outros
-- gatilhos em 20261217) e a pontuacao passaria a depender de qual perfil fosse
-- lido primeiro.
--
-- Este guard:
--   1. cria dois perfis por organizacao e prova que ativar o segundo desativa o
--      primeiro na MESMA instrucao (sem janela de dois ativos);
--   2. prova que o banco recusa dois ativos mesmo sem passar pelo gatilho
--      (indice unico), ou seja, a garantia nao depende de um so mecanismo;
--   3. prova que a mesma coisa em OUTRA organizacao nao e afetada;
--   4. confere que a nota minima usada por get_dashboard_stats e a mesma de
--      ipc_qualified_threshold (o front le a segunda).
--
-- Termina em ROLLBACK. Uso: scripts/check-perfil-ideal.sh
-- =============================================================================

BEGIN;

SET LOCAL timezone = 'UTC';

DO $$
DECLARE
  v_org_a   uuid := 'e1670000-0000-4000-8000-0000000000aa';
  v_org_b   uuid := 'e1670000-0000-4000-8000-0000000000bb';
  v_dono    uuid := 'e1670000-0000-4000-8000-000000000001';
  v_ia      uuid := 'e1670000-0000-4000-8000-0000000000c1';
  v_ib      uuid := 'e1670000-0000-4000-8000-0000000000c2';
  v_ic      uuid := 'e1670000-0000-4000-8000-0000000000c3';
  v_b1      uuid := 'e1670000-0000-4000-8000-0000000000c4';
  v_erros   text[] := ARRAY[]::text[];
  v_ativos  int;
  v_sql     text;
  v_limite  int;
  v_fonte   text;
BEGIN
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (v_dono, 'e167-dono@guard.local', '00000000-0000-0000-0000-000000000000',
          'authenticated', 'authenticated');

  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (v_org_a, 'Guard E167 A', 'guard-e167-a', v_dono),
         (v_org_b, 'Guard E167 B', 'guard-e167-b', v_dono);

  -- (1) Dois perfis na organizacao A, ambos nascem inativos.
  INSERT INTO public.ipc_config (id, organization_id, user_id, name, is_active, criteria)
  VALUES (v_ia, v_org_a, v_dono, 'Perfil A1', false, '[]'::jsonb),
         (v_ib, v_org_a, v_dono, 'Perfil A2', false, '[]'::jsonb);

  UPDATE public.ipc_config SET is_active = true WHERE id = v_ia;
  UPDATE public.ipc_config SET is_active = true WHERE id = v_ib;

  SELECT count(*) INTO v_ativos
    FROM public.ipc_config WHERE organization_id = v_org_a AND is_active;
  IF v_ativos <> 1 THEN
    v_erros := v_erros || format('ativar o 2o perfil deixou %s ativos (esperado 1)', v_ativos);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.ipc_config WHERE id = v_ib AND is_active) THEN
    v_erros := v_erros || 'o perfil recem-ativado nao ficou ativo'::text;
  END IF;
  IF EXISTS (SELECT 1 FROM public.ipc_config WHERE id = v_ia AND is_active) THEN
    v_erros := v_erros || 'o perfil anterior continuou ativo'::text;
  END IF;

  -- (2) Sem passar pelo gatilho: o indice unico ainda recusa.
  v_sql := 'SET CONSTRAINTS ALL DEFERRED; ' ||
           format('UPDATE public.ipc_config SET is_active = true WHERE id = %L', v_ia);
  BEGIN
    -- Desliga o gatilho so nesta transacao para provar o indice isoladamente.
    ALTER TABLE public.ipc_config DISABLE TRIGGER trg_ipc_config_unico_ativo;
    BEGIN
      UPDATE public.ipc_config SET is_active = true WHERE id = v_ia;
      v_erros := v_erros || 'o banco aceitou dois perfis ativos sem o gatilho (indice unico ausente)'::text;
    EXCEPTION WHEN unique_violation THEN
      NULL; -- esperado
    END;
    ALTER TABLE public.ipc_config ENABLE TRIGGER trg_ipc_config_unico_ativo;
  EXCEPTION WHEN others THEN
    ALTER TABLE public.ipc_config ENABLE TRIGGER trg_ipc_config_unico_ativo;
    RAISE;
  END;

  -- (3) Outra organizacao nao e afetada: ativar em B nao mexe em A.
  INSERT INTO public.ipc_config (id, organization_id, user_id, name, is_active, criteria)
  VALUES (v_ic, v_org_b, v_dono, 'Perfil B1', true, '[]'::jsonb),
         (v_b1, v_org_b, v_dono, 'Perfil B2', false, '[]'::jsonb);

  UPDATE public.ipc_config SET is_active = true WHERE id = v_b1;

  IF NOT EXISTS (SELECT 1 FROM public.ipc_config WHERE id = v_b1 AND is_active) THEN
    v_erros := v_erros || 'ativar perfil na organizacao B nao funcionou'::text;
  END IF;
  IF EXISTS (SELECT 1 FROM public.ipc_config WHERE id = v_ic AND is_active) THEN
    v_erros := v_erros || 'ativar perfil em B desativou o 1o de B'::text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.ipc_config WHERE id = v_ib AND is_active) THEN
    v_erros := v_erros || 'ativar perfil em B mexeu na organizacao A'::text;
  END IF;

  -- (4) A nota minima e a mesma nos dois lugares.
  SELECT t::int INTO v_limite FROM public.ipc_qualified_threshold() AS t;
  SELECT pg_get_functiondef(p.oid)
    INTO v_fonte
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.proname = 'get_dashboard_stats'
   LIMIT 1;

  IF v_fonte IS NULL THEN
    v_erros := v_erros || 'get_dashboard_stats nao existe'::text;
  ELSIF v_fonte !~ format('ipc_qualified_threshold\(\)|>=\s*%s', v_limite) THEN
    v_erros := v_erros
      || format('get_dashboard_stats nao usa o limite de %s (ipc_qualified_threshold)', v_limite)::text;
  END IF;

  IF array_length(v_erros, 1) > 0 THEN
    RAISE EXCEPTION 'Perfil ideal / nota de qualificacao (E167): %', array_to_string(v_erros, ' | ');
  END IF;
END $$;

ROLLBACK;