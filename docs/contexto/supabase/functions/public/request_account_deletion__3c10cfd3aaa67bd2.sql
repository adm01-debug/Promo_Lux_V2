CREATE OR REPLACE FUNCTION public.request_account_deletion(_confirmation text, _reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _email text;
  _id uuid;
  _due timestamptz := now() + interval '30 days';
  _org record;
  _dsar_id uuid;
  _dsar_ids uuid[] := ARRAY[]::uuid[];
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF upper(btrim(coalesce(_confirmation, ''))) <> 'EXCLUIR MINHA CONTA' THEN
    RAISE EXCEPTION 'confirmacao invalida: digite exatamente EXCLUIR MINHA CONTA' USING ERRCODE = '22023';
  END IF;

  -- E-mail do titular: auth.users e a fonte, com o claim do JWT como reserva.
  -- Nenhuma outra funcao deste repositorio le auth.users, entao a leitura vai
  -- protegida: se o schema auth nao estiver acessivel, o pedido nao morre aqui.
  BEGIN
    SELECT u.email INTO _email FROM auth.users u WHERE u.id = _uid;
  EXCEPTION WHEN insufficient_privilege OR undefined_table THEN
    _email := NULL;
  END;

  IF _email IS NULL OR position('@' in _email) <= 1 THEN
    _email := nullif(btrim(coalesce(auth.jwt() ->> 'email', '')), '');
  END IF;

  IF _email IS NULL OR position('@' in _email) <= 1 THEN
    RAISE EXCEPTION 'conta sem e-mail valido: fale com o encarregado de dados' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.account_deletion_requests
    WHERE user_id = _uid AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'ja existe um pedido de eliminacao em andamento para esta conta' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.account_deletion_requests (user_id, subject_email, reason, due_at)
  VALUES (_uid, lower(btrim(_email)), nullif(btrim(coalesce(_reason, '')), ''), _due)
  RETURNING id INTO _id;

  -- Espelha um pedido DSAR de erasure em cada organizacao do titular: e la que
  -- ficam os dados tratados e e o admin da organizacao que executa o
  -- apagamento, com o motor que ja existe.
  FOR _org IN
    SELECT m.organization_id
    FROM public.organization_members m
    WHERE m.user_id = _uid
  LOOP
    INSERT INTO public.data_subject_requests (
      organization_id, request_type, subject_email, subject_user_id,
      legal_basis, notes, due_at
    ) VALUES (
      _org.organization_id, 'erasure', lower(btrim(_email)), _uid,
      'LGPD art. 18, VI (eliminacao a pedido do titular)',
      'Pedido de exclusao de conta aberto pelo proprio titular (account_deletion_requests ' || _id::text || ').',
      _due
    )
    RETURNING id INTO _dsar_id;

    _dsar_ids := _dsar_ids || _dsar_id;
  END LOOP;

  UPDATE public.account_deletion_requests
     SET dsar_request_ids = _dsar_ids, updated_at = now()
   WHERE id = _id;

  RETURN jsonb_build_object(
    'request_id', _id,
    'status', 'pending',
    'due_at', _due,
    'organizations_notified', coalesce(array_length(_dsar_ids, 1), 0)
  );
END;
$function$
