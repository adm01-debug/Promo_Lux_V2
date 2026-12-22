-- =============================================================================
-- A-161: drenar a fila de erros de TODAS as organizacoes num desastre
-- =============================================================================
-- O runbook de desastre manda rodar `replay_*_dead_letter_batch(NULL, ...)`
-- para esvaziar a fila de erros, mas as tres funcoes exigiam `auth.uid()` e
-- so devolviam itens das organizacoes de que o chamador participa. Num
-- desastre quem opera e o service_role (painel SQL do Supabase, pg_cron,
-- restore), que nao tem JWT de usuario: a funcao respondia "Nao autenticado"
-- e nao havia caminho nenhum para drenar a fila inteira.
--
-- Passa a valer o portao canonico `public.assert_service_or_admin()`, o mesmo
-- que as demais funcoes de operacao usam: sem `auth.uid()`, service_role ou
-- admin de plataforma passa e enxerga todas as organizacoes; qualquer outro
-- chamador recebe 42501. Com `auth.uid()` nada muda — o membro continua vendo
-- so o que e dele, e o `_organization_id` informado continua sendo conferido.
--
-- Os corpos abaixo sao os de producao (`origin/contexto`) com exatamente duas
-- mudancas em cada um: o portao de entrada e o `OR v_global` no filtro por
-- participacao. Nada mais foi tocado.

CREATE OR REPLACE FUNCTION public.replay_dead_letter_batch(_organization_id uuid DEFAULT NULL::uuid, _limit integer DEFAULT 500)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE v_user uuid := auth.uid();
  v_global boolean := false; v_dlq public.scrape_dead_letter; v_count integer := 0;
BEGIN
  -- A-161: sem JWT (painel SQL com service_role, pg_cron, restore) o operador
  -- de desastre nao tinha como drenar a fila de TODAS as organizacoes. O portao
  -- canonico decide: service_role ou admin passa e enxerga tudo; qualquer outro
  -- chamador continua limitado as organizacoes de que participa.
  IF v_user IS NULL THEN
    PERFORM public.assert_service_or_admin();
    v_global := true;
  END IF;
  IF NOT v_global AND _organization_id IS NOT NULL AND NOT public.is_org_member(_organization_id, v_user) THEN RAISE EXCEPTION 'Acesso negado à organização'; END IF;
  FOR v_dlq IN SELECT d.* FROM public.scrape_dead_letter d WHERE d.replayed_at IS NULL AND (_organization_id IS NULL OR d.organization_id=_organization_id) AND (v_global OR public.is_org_member(d.organization_id, v_user)) ORDER BY d.failed_at ASC LIMIT GREATEST(_limit,1) FOR UPDATE SKIP LOCKED LOOP
    INSERT INTO public.scrape_queue (organization_id, user_id, scrape_job_id, source, payload, next_run_at) VALUES (v_dlq.organization_id, v_dlq.user_id, v_dlq.scrape_job_id, v_dlq.source, v_dlq.payload, now());
    UPDATE public.scrape_dead_letter SET replayed_at=now() WHERE id=v_dlq.id;
    IF v_dlq.scrape_job_id IS NOT NULL THEN UPDATE public.scrape_jobs SET status='pending', error_message=NULL, updated_at=now() WHERE id=v_dlq.scrape_job_id; END IF;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.replay_web_dead_letter_batch(p_organization_id uuid DEFAULT NULL::uuid, p_dlq_ids uuid[] DEFAULT NULL::uuid[], p_limit integer DEFAULT 50, p_actor uuid DEFAULT NULL::uuid, p_reason text DEFAULT 'manual_replay'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_user UUID := COALESCE(p_actor, auth.uid());
  v_global boolean := false;
  v_dlq public.web_scrape_dead_letter;
  v_count INTEGER := 0;
  v_ids UUID[] := ARRAY[]::UUID[];
  v_payload JSONB;
BEGIN
  -- A-161: sem JWT (painel SQL com service_role, pg_cron, restore) o operador
  -- de desastre nao tinha como drenar a fila de TODAS as organizacoes. O portao
  -- canonico decide: service_role ou admin passa e enxerga tudo; qualquer outro
  -- chamador continua limitado as organizacoes de que participa.
  IF v_user IS NULL THEN
    PERFORM public.assert_service_or_admin();
    v_global := true;
  END IF;
  IF NOT v_global AND p_organization_id IS NOT NULL AND NOT public.has_org_role(p_organization_id, v_user, 'admin') THEN
    RAISE EXCEPTION 'Somente administradores da organização podem reprocessar a fila morta'
      USING ERRCODE = '42501';
  END IF;

  FOR v_dlq IN
    SELECT d.* FROM public.web_scrape_dead_letter d
    WHERE d.replayed_at IS NULL
      AND (p_organization_id IS NULL OR d.organization_id = p_organization_id)
      AND (p_dlq_ids IS NULL OR d.id = ANY(p_dlq_ids))
      AND (v_global OR public.has_org_role(d.organization_id, v_user, 'admin'))
    ORDER BY d.failed_at ASC
    LIMIT GREATEST(COALESCE(p_limit, 50), 1)
    FOR UPDATE SKIP LOCKED
  LOOP
    v_payload := v_dlq.payload;
    INSERT INTO public.web_scrape_queue (
      organization_id, user_id, url, formats, extract_schema,
      wait_for_ms, max_bytes, config_hash, trace_id, next_run_at
    ) VALUES (
      v_dlq.organization_id, v_dlq.user_id, v_dlq.url,
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(v_payload->'formats')), ARRAY['markdown']),
      v_payload->'extract_schema',
      COALESCE((v_payload->>'wait_for_ms')::INTEGER, 0),
      COALESCE((v_payload->>'max_bytes')::INTEGER, 2097152),
      encode(extensions.gen_random_bytes(16), 'hex'),
      COALESCE(v_dlq.trace_id, gen_random_uuid()),
      now()
    );
    UPDATE public.web_scrape_dead_letter SET replayed_at = now() WHERE id = v_dlq.id;
    v_count := v_count + 1;
    v_ids := array_append(v_ids, v_dlq.id);
  END LOOP;

  IF v_count > 0 THEN
    BEGIN
      INSERT INTO public.audit_logs (
        actor_id, table_name, record_id, action, organization_id, metadata
      ) VALUES (
        v_user, 'web_scrape_dead_letter', v_ids[1], 'execute'::audit_action,
        p_organization_id,
        jsonb_build_object(
          'operation', 'replay_web_dead_letter_batch',
          'reason', COALESCE(p_reason, 'manual_replay'),
          'replayed_count', v_count,
          'dlq_ids', to_jsonb(v_ids)
        )
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'audit_log_failed: %', SQLERRM;
    END;
  END IF;

  RETURN jsonb_build_object('replayed_count', v_count, 'dlq_ids', to_jsonb(v_ids));
END;
$$;

CREATE OR REPLACE FUNCTION public.replay_instagram_dead_letter_batch(p_organization_id uuid DEFAULT NULL::uuid, p_dlq_ids uuid[] DEFAULT NULL::uuid[], p_limit integer DEFAULT 50, p_actor uuid DEFAULT NULL::uuid, p_reason text DEFAULT 'manual_replay'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_user uuid := COALESCE(p_actor, auth.uid());
  v_global boolean := false;
  v_cap integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 500);
  v_replayed uuid[] := ARRAY[]::uuid[];
  v_skipped_active uuid[] := ARRAY[]::uuid[];
  v_orgs uuid[] := ARRAY[]::uuid[];
  v_row record;
  v_new_queue_id uuid;
  v_config_hash text;
BEGIN
  -- A-161: sem JWT (painel SQL com service_role, pg_cron, restore) o operador
  -- de desastre nao tinha como drenar a fila de TODAS as organizacoes. O portao
  -- canonico decide: service_role ou admin passa e enxerga tudo; qualquer outro
  -- chamador continua limitado as organizacoes de que participa.
  IF v_user IS NULL THEN
    PERFORM public.assert_service_or_admin();
    v_global := true;
  END IF;
  IF NOT v_global AND p_organization_id IS NOT NULL AND NOT public.has_org_role(p_organization_id, v_user, 'admin') THEN
    RAISE EXCEPTION 'Somente administradores da organização podem reprocessar a fila morta'
      USING ERRCODE = '42501';
  END IF;

  -- Seleciona candidatos com lock para evitar corrida entre operadores.
  FOR v_row IN
    SELECT dl.*
    FROM public.instagram_scrape_dead_letter dl
    WHERE (p_dlq_ids IS NULL OR dl.id = ANY(p_dlq_ids))
      AND (p_organization_id IS NULL OR dl.organization_id = p_organization_id)
      AND (v_global OR public.has_org_role(dl.organization_id, v_user, 'admin'))
    ORDER BY dl.last_seen_at DESC
    LIMIT v_cap
    FOR UPDATE SKIP LOCKED
  LOOP
    -- Recomputa config_hash canônico (org|type|value|params_ordenado)
    v_config_hash := encode(
      extensions.digest(
        v_row.organization_id::text || '|' ||
        v_row.target_type || '|' ||
        v_row.target_value || '|' ||
        COALESCE(v_row.params::text, '{}'),
        'sha256'
      ),
      'hex'
    );

    -- Idempotência: se já existe job ativo com mesmo config_hash, pula.
    IF EXISTS (
      SELECT 1 FROM public.instagram_scrape_queue q
      WHERE q.organization_id = v_row.organization_id
        AND q.config_hash = v_config_hash
        AND q.status IN ('queued','running')
    ) THEN
      v_skipped_active := array_append(v_skipped_active, v_row.id);
      CONTINUE;
    END IF;

    INSERT INTO public.instagram_scrape_queue(
      organization_id, target_type, target_value, params,
      config_hash, status, attempt, max_attempts, next_run_at,
      created_by
    )
    VALUES (
      v_row.organization_id, v_row.target_type, v_row.target_value, v_row.params,
      v_config_hash, 'queued', 0, 4, now(),
      v_user
    )
    RETURNING id INTO v_new_queue_id;

    DELETE FROM public.instagram_scrape_dead_letter WHERE id = v_row.id;

    v_replayed := array_append(v_replayed, v_row.id);
    IF NOT (v_row.organization_id = ANY(v_orgs)) THEN
      v_orgs := array_append(v_orgs, v_row.organization_id);
    END IF;
  END LOOP;

  -- Auditoria (best-effort -- não bloqueia replay se falhar)
  BEGIN
    INSERT INTO public.audit_logs(
      action, table_name, record_id, actor_id, organization_id, metadata
    )
    SELECT
      'execute'::audit_action,
      'instagram_scrape_dead_letter',
      v_replayed[1],
      v_user,
      unnest_orgs,
      jsonb_build_object(
        'reason', p_reason,
        'replayed_count', array_length(v_replayed, 1),
        'skipped_active_count', array_length(v_skipped_active, 1),
        'replayed_ids', to_jsonb(v_replayed),
        'skipped_ids', to_jsonb(v_skipped_active)
      )
    FROM unnest(CASE WHEN array_length(v_orgs,1) IS NULL THEN ARRAY[NULL]::uuid[] ELSE v_orgs END) AS unnest_orgs
    WHERE array_length(v_replayed, 1) IS NOT NULL;
  EXCEPTION WHEN OTHERS THEN
    -- não propaga falhas de auditoria
    NULL;
  END;

  RETURN jsonb_build_object(
    'replayed', COALESCE(array_length(v_replayed, 1), 0),
    'skipped_active', COALESCE(array_length(v_skipped_active, 1), 0),
    'replayed_ids', to_jsonb(v_replayed),
    'skipped_ids', to_jsonb(v_skipped_active),
    'organizations_affected', to_jsonb(v_orgs),
    'cap', v_cap
  );
END;
$$;

-- Os grants nao mudam (a assinatura e a mesma), mas ficam explicitos para o
-- caso de a funcao ser recriada em um ambiente novo.
REVOKE ALL ON FUNCTION public.replay_dead_letter_batch(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.replay_dead_letter_batch(uuid, integer) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.replay_web_dead_letter_batch(uuid, uuid[], integer, uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.replay_web_dead_letter_batch(uuid, uuid[], integer, uuid, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.replay_instagram_dead_letter_batch(uuid, uuid[], integer, uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.replay_instagram_dead_letter_batch(uuid, uuid[], integer, uuid, text) TO authenticated, service_role;
