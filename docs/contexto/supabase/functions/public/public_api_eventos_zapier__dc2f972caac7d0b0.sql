CREATE OR REPLACE FUNCTION public.public_api_eventos_zapier(_key_hash text, _limit integer DEFAULT 25, _after text DEFAULT NULL::text, _table_name text DEFAULT NULL::text, _action text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_auth   RECORD;
  v_limit  INTEGER := least(greatest(coalesce(_limit, 25), 1), 100);
  v_after  BIGINT;
  v_events JSONB;
  v_last   BIGINT;
  v_count  INTEGER;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);
  IF v_auth.key_id IS NULL THEN
    RETURN jsonb_build_object('status', 401);
  END IF;
  IF v_auth.allowed IS NOT TRUE THEN
    RETURN jsonb_build_object('status', 429,
      'current_count', v_auth.current_count, 'reset_at', v_auth.reset_at);
  END IF;

  -- Cursor ilegivel nao vira erro (o Zapier manda o que guardou): cai para o
  -- inicio e entrega o que houver, que e' melhor do que um Zap que nunca roda.
  BEGIN
    v_after := NULLIF(regexp_replace(coalesce(_after, ''), '\D', '', 'g'), '')::BIGINT;
  EXCEPTION WHEN OTHERS THEN
    v_after := NULL;
  END;

  WITH page AS MATERIALIZED (
    SELECT e.seq, e.audit_id, e.action, e.table_name, e.record_id,
           e.new_data, e.metadata, e.created_at
      FROM public.public_api_event_stream e
     WHERE CASE WHEN v_auth.organization_id IS NOT NULL
                THEN e.organization_id = v_auth.organization_id
                ELSE e.actor_id = v_auth.user_id
           END
       AND (v_after IS NULL OR e.seq > v_after)
       AND (_table_name IS NULL OR e.table_name = _table_name)
       AND (
         _action IS NULL
         OR e.action = (CASE lower(_action)
                          WHEN 'insert' THEN 'create'
                          WHEN 'create' THEN 'create'
                          WHEN 'update' THEN 'update'
                          WHEN 'delete' THEN 'delete'
                          ELSE lower(_action)
                        END)
       )
     ORDER BY e.seq ASC
     LIMIT v_limit
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'id', p.audit_id,
           'seq', p.seq,
           'action', p.action,
           'table', p.table_name,
           'record_id', p.record_id,
           'payload', p.new_data,
           'metadata', p.metadata,
           'occurred_at', p.created_at
         ) ORDER BY p.seq ASC), '[]'::jsonb),
         count(*)::INTEGER,
         max(p.seq)
    INTO v_events, v_count, v_last
    FROM page p;

  RETURN jsonb_build_object(
    'status', 200,
    'events', v_events,
    'next_cursor', CASE WHEN v_count > 0 THEN v_last::TEXT ELSE _after END,
    'key_id', v_auth.key_id,
    'user_id', v_auth.user_id,
    'prefix', v_auth.prefix,
    'organization_id', v_auth.organization_id
  );
END;
$function$
