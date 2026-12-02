-- ---------------------------------------------------------------------------
-- ETAPA 128 (achado G32-3): a API publica passa a enxergar a ORGANIZACAO
-- ---------------------------------------------------------------------------
-- A chave de API pertence a organizacao (`api_keys.organization_id`, NOT NULL
-- nesta base -- ver 20261126120000_quota_api_publica_por_organizacao.sql:13-14),
-- mas `public_api_list` filtrava por `t.user_id = v_auth.user_id`
-- (20261124230000:84, mantido na 20261126130000). Resultado: o integrador via
-- apenas o que o administrador dono da chave cadastrou; tudo o que os
-- operadores da mesma conta criaram simplesmente nao existia para a
-- integracao, sem erro nenhum. A quota, por outro lado, ja e da conta inteira
-- desde a etapa 039 -- o escopo da leitura ficou para tras.
--
-- O handler da edge function (`supabase/functions/public-api/index.ts`) muda no
-- mesmo sentido e no mesmo commit; esta funcao e o caminho rapido de UM
-- round-trip do GET de lista e tem de concordar com ele.
--
-- Contrato preservado em tudo o mais, igual a 20261126130000: authenticate_api_key
-- segue sendo a unica autoridade de 401/429 e de quota, ILIKE em name/sector so
-- quando o parametro vem, ORDER BY created_at DESC, LIMIT/OFFSET, total =
-- count(*), retorno em json (preserva a ordem das chaves), TimeZone UTC,
-- `deleted_at IS NULL` para companies/deals (lixeira, ADR-008) e execute so para
-- service_role.
--
-- Caminho de reserva por `user_id`: mantido para a chave que chegar sem
-- organizacao. Nesta base nao deveria existir (a coluna e NOT NULL), mas trocar
-- um filtro por outro sem reserva faria uma chave assim deixar de ver tudo de
-- uma vez -- e um 200 com lista vazia nao avisa ninguem.
--
-- Efeito esperado no cliente: a API passa a devolver MAIS registros do que
-- antes (todos os da conta, nao so os do administrador). Quem consome a
-- listagem precisa ser avisado -- esta e a razao pela qual a etapa exige
-- aprovacao do dono antes do merge.
-- ---------------------------------------------------------------------------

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
