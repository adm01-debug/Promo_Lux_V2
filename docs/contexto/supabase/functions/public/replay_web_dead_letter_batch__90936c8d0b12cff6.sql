CREATE OR REPLACE FUNCTION public.replay_web_dead_letter_batch(p_organization_id uuid DEFAULT NULL::uuid, p_dlq_ids uuid[] DEFAULT NULL::uuid[], p_limit integer DEFAULT 50, p_actor uuid DEFAULT NULL::uuid, p_reason text DEFAULT 'manual_replay'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user UUID := COALESCE(p_actor, auth.uid());
  v_global boolean := false;
  v_dlq public.web_scrape_dead_letter;
  v_count INTEGER := 0;
  v_ids UUID[] := ARRAY[]::UUID[];
  v_payload JSONB;
BEGIN
  PERFORM public.exigir_aal2_admin();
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
$function$
