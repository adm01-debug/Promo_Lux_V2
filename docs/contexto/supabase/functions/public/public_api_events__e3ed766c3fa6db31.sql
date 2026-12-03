CREATE OR REPLACE FUNCTION public.public_api_events(_key_hash text, _limit integer DEFAULT 25, _after uuid DEFAULT NULL::uuid, _table_name text DEFAULT NULL::text, _action text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_auth   RECORD;
  v_limit  INTEGER := least(greatest(coalesce(_limit, 25), 1), 100);
  v_events JSONB;
  v_last   UUID;
  v_count  INTEGER;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);

  IF v_auth.key_id IS NULL THEN
    RETURN jsonb_build_object('status', 401);
  END IF;

  IF v_auth.allowed IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'status', 429,
      'current_count', v_auth.current_count,
      'reset_at', v_auth.reset_at
    );
  END IF;

  WITH page AS MATERIALIZED (
    SELECT a.id, a.action, a.table_name, a.record_id, a.new_data, a.metadata, a.created_at
      FROM public.audit_logs a
     WHERE CASE WHEN v_auth.organization_id IS NOT NULL
                THEN a.organization_id = v_auth.organization_id
                ELSE a.actor_id = v_auth.user_id
           END
       AND (_after IS NULL OR a.id < _after)
       AND (_table_name IS NULL OR a.table_name = _table_name)
       -- audit_logs.action e o enum public.audit_action, com rotulos MINUSCULOS
       -- (create/update/delete/execute). O codigo antigo mandava action.toUpperCase()
       -- para o PostgREST, entao ?action=UPDATE virava
       -- 500 invalid input value for enum audit_action: "UPDATE" em 100% das chamadas.
       -- Aqui os valores documentados na API (INSERT/UPDATE/DELETE) sao mapeados para
       -- os rotulos do enum; um valor desconhecido continua virando erro, como antes.
       AND (
         _action IS NULL
         OR a.action = (
           CASE lower(_action)
             WHEN 'insert'  THEN 'create'
             WHEN 'create'  THEN 'create'
             WHEN 'update'  THEN 'update'
             WHEN 'delete'  THEN 'delete'
             WHEN 'execute' THEN 'execute'
             ELSE _action
           END
         )::public.audit_action
       )
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT v_limit
  )
  SELECT
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'action', p.action,
        'table', p.table_name,
        'record_id', p.record_id,
        'payload', p.new_data,
        'metadata', p.metadata,
        'occurred_at', p.created_at
      ) ORDER BY p.created_at DESC, p.id DESC
    ), '[]'::jsonb),
    count(*)::INTEGER,
    (array_agg(p.id ORDER BY p.created_at DESC, p.id DESC))[v_limit]
    INTO v_events, v_count, v_last
    FROM page p;

  RETURN jsonb_build_object(
    'status', 200,
    'events', v_events,
    'next_cursor', CASE WHEN v_count = v_limit THEN v_last ELSE NULL END,
    'key_id', v_auth.key_id,
    'user_id', v_auth.user_id,
    'prefix', v_auth.prefix,
    'organization_id', v_auth.organization_id
  );
END;
$function$
