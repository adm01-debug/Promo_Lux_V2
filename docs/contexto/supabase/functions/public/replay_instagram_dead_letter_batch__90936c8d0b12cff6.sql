CREATE OR REPLACE FUNCTION public.replay_instagram_dead_letter_batch(p_organization_id uuid DEFAULT NULL::uuid, p_dlq_ids uuid[] DEFAULT NULL::uuid[], p_limit integer DEFAULT 50, p_actor uuid DEFAULT NULL::uuid, p_reason text DEFAULT 'manual_replay'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
