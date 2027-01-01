-- Desfazer da E169 (20261227140640): a listagem da API publica volta a olhar a lixeira
-- nas TRES tabelas. A E169 so trocou o filtro de lixeira; o corpo devolvido aqui e o
-- exato de 20261202132000 (etapa 128), sem nenhuma outra alteracao. Nenhuma linha e apagada.
\set ON_ERROR_STOP on
BEGIN;
CREATE OR REPLACE FUNCTION public.public_api_list(
  _key_hash TEXT,
  _table_name TEXT,
  _limit INTEGER DEFAULT 50,
  _offset INTEGER DEFAULT 0,
  _name TEXT DEFAULT NULL,
  _sector TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth   RECORD;
  v_limit  INTEGER := greatest(coalesce(_limit, 50), 1);
  v_offset INTEGER := greatest(coalesce(_offset, 0), 0);
  v_where  TEXT;
  v_items  JSON;
  v_total  BIGINT;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  IF _table_name IS NULL
     OR _table_name NOT IN ('companies', 'deals', 'stakeholders') THEN
    RAISE EXCEPTION 'recurso nao permitido na API publica: %', _table_name;
  END IF;

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);

  IF v_auth.key_id IS NULL THEN
    RETURN json_build_object('status', 401);
  END IF;

  IF v_auth.allowed IS NOT TRUE THEN
    RETURN json_build_object(
      'status', 429,
      'current_count', v_auth.current_count,
      'reset_at', v_auth.reset_at
    );
  END IF;

  -- Etapa 128: escopo da conta, com reserva por usuario para chave sem org.
  IF v_auth.organization_id IS NOT NULL THEN
    v_where := format('t.organization_id = %L', v_auth.organization_id);
  ELSE
    v_where := format('t.user_id = %L', v_auth.user_id);
  END IF;

  -- Lixeira (ADR-008): so as tabelas que tem a coluna.
  IF _table_name IN ('companies', 'deals') THEN
    v_where := v_where || ' AND t.deleted_at IS NULL';
  END IF;

  IF _name IS NOT NULL THEN
    v_where := v_where || format(' AND t.name ILIKE %L', '%' || _name || '%');
  END IF;

  IF _sector IS NOT NULL THEN
    v_where := v_where || format(' AND t.sector ILIKE %L', '%' || _sector || '%');
  END IF;

  EXECUTE format('SELECT count(*) FROM public.%I t WHERE %s', _table_name, v_where)
     INTO v_total;

  EXECUTE format(
    'SELECT coalesce(json_agg(t), ''[]''::json) FROM ('
    || ' SELECT * FROM public.%I t WHERE %s'
    || ' ORDER BY t.created_at DESC LIMIT %s OFFSET %s'
    || ') t',
    _table_name, v_where, v_limit, v_offset
  ) INTO v_items;

  RETURN json_build_object(
    'status', 200,
    'items', v_items,
    'total', v_total,
    'key_id', v_auth.key_id,
    'user_id', v_auth.user_id,
    'prefix', v_auth.prefix,
    'organization_id', v_auth.organization_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.public_api_list(TEXT, TEXT, INTEGER, INTEGER, TEXT, TEXT) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.public_api_list(TEXT, TEXT, INTEGER, INTEGER, TEXT, TEXT) TO service_role;

-- Reverter: reaplicar 20261126130000_api_publica_sem_exclusao_fisica.sql.

COMMIT;
