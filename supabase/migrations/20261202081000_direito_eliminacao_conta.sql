-- Etapa 152 (achado G7-1): o direito de eliminacao prometido em docs/LGPD.md:21
-- passa a existir no sistema.
--
-- O documento dizia: 'Funcao "Excluir Conta" que remove permanentemente os
-- dados (soft-delete por 30 dias para seguranca, seguido de hard-delete)'. Nao
-- havia nada: nem botao, nem funcao, nem rota. O que existe e o fluxo DSAR
-- (20261122250000_dsar_lgpd.sql), que so o ADMIN da organizacao pode acionar —
-- o titular nao tinha caminho nenhum.
--
-- Decisao desta etapa (a mais conservadora e reversivel das duas que o plano
-- oferece, e que mantem a promessa do documento de pe):
--   * O titular abre o pedido ele mesmo, com confirmacao explicita por frase
--     ('EXCLUIR MINHA CONTA'), validada no banco e nao so na tela.
--   * O pedido NAO apaga nada. Ele abre a janela de 30 dias (prazo legal da
--     LGPD art. 19 / GDPR art. 12) e espelha um pedido 'erasure' no fluxo DSAR
--     de cada organizacao do titular, para o admin atender com o motor que ja
--     existe (fulfill_dsar_request -> erase_subject_data, pseudonimizacao que
--     preserva a trilha de auditoria exigida por lei).
--   * Enquanto esta pendente, o titular CANCELA o proprio pedido — e por isso
--     que este fluxo e reversivel: nada e destruido pela abertura do pedido.
--   * Hard-delete nao entra aqui. Eliminacao permanente e irreversivel por
--     definicao e nao se decide numa etapa de engenharia: o documento foi
--     corrigido para descrever a pseudonimizacao irreversivel de identificadores
--     (que e o que o sistema faz) em vez de prometer apagar linhas.
--
-- Auditoria: gatilho log_audit_event_safe na tabela nova — abertura e
-- cancelamento ficam registrados com ator, antes e depois.

CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  subject_email text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  reason text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  due_at timestamptz NOT NULL,
  cancelled_at timestamptz,
  completed_at timestamptz,
  dsar_request_ids uuid[] NOT NULL DEFAULT ARRAY[]::uuid[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT account_deletion_requests_status_chk
    CHECK (status IN ('pending', 'cancelled', 'completed')),
  CONSTRAINT account_deletion_requests_email_chk
    CHECK (position('@' in subject_email) > 1)
);

COMMENT ON TABLE public.account_deletion_requests IS
  'Etapa 152: pedido de eliminacao de conta aberto pelo proprio titular. Nao apaga dado nenhum; abre o prazo de 30 dias e espelha pedidos DSAR de erasure.';

-- Um pedido aberto por titular: reabrir sem cancelar o anterior nao faz sentido
-- e so bagunca o prazo legal.
CREATE UNIQUE INDEX IF NOT EXISTS idx_account_deletion_requests_pendente
  ON public.account_deletion_requests (user_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_account_deletion_requests_due
  ON public.account_deletion_requests (status, due_at);

REVOKE ALL ON public.account_deletion_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.account_deletion_requests TO authenticated;
GRANT ALL ON public.account_deletion_requests TO service_role;

ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;

-- O titular ve o proprio pedido. A escrita e so pelas RPCs SECURITY DEFINER.
DROP POLICY IF EXISTS "adr_select_own" ON public.account_deletion_requests;
CREATE POLICY "adr_select_own"
  ON public.account_deletion_requests
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "adr_service_role" ON public.account_deletion_requests;
CREATE POLICY "adr_service_role"
  ON public.account_deletion_requests
  FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE OR REPLACE TRIGGER trg_account_deletion_requests_updated_at
  BEFORE UPDATE ON public.account_deletion_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE TRIGGER trg_audit_account_deletion_requests
  AFTER INSERT OR UPDATE OR DELETE ON public.account_deletion_requests
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event_safe();

-- ---------------------------------------------------------------------------
-- Abertura do pedido pelo proprio titular.
-- A frase de confirmacao e verificada aqui tambem: confirmacao que vive so na
-- tela nao e confirmacao, qualquer chamada direta a API passaria por cima.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_account_deletion(
  _confirmation text,
  _reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.request_account_deletion(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_account_deletion(text, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- Cancelamento pelo titular: o que torna o fluxo reversivel dentro dos 30 dias.
-- Os pedidos DSAR espelhados que o admin ainda nao atendeu sao recusados com
-- motivo; os ja atendidos ficam como estao (pseudonimizacao nao volta atras).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_account_deletion()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _req public.account_deletion_requests%ROWTYPE;
  _cancelados integer := 0;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO _req
  FROM public.account_deletion_requests
  WHERE user_id = _uid AND status = 'pending'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'nothing_to_cancel');
  END IF;

  UPDATE public.data_subject_requests
     SET status = 'rejected',
         rejection_reason = 'Cancelado pelo titular (pedido de exclusao de conta ' || _req.id::text || ').',
         updated_at = now()
   WHERE id = ANY (_req.dsar_request_ids)
     AND status IN ('pending', 'processing');

  GET DIAGNOSTICS _cancelados = ROW_COUNT;

  UPDATE public.account_deletion_requests
     SET status = 'cancelled', cancelled_at = now(), updated_at = now()
   WHERE id = _req.id;

  RETURN jsonb_build_object(
    'status', 'cancelled',
    'request_id', _req.id,
    'dsar_requests_cancelled', _cancelados
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_account_deletion() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_account_deletion() TO authenticated;

-- ---------------------------------------------------------------------------
-- Estado do pedido do proprio titular, para a tela de Configuracoes.
--
-- Nao e STABLE de proposito: quando TODAS as organizacoes ja atenderam o
-- erasure espelhado, esta funcao fecha o pedido ('completed') na mesma chamada.
-- E o unico ponto do fluxo que sabe que o ciclo terminou, e fechar aqui evita
-- um segundo endpoint que o painel teria de chamar sozinho.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.my_account_deletion_request()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _req public.account_deletion_requests%ROWTYPE;
  _pendentes integer;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO _req
  FROM public.account_deletion_requests
  WHERE user_id = _uid
  ORDER BY requested_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'none');
  END IF;

  SELECT count(*)::integer INTO _pendentes
  FROM public.data_subject_requests
  WHERE id = ANY (_req.dsar_request_ids)
    AND status IN ('pending', 'processing');

  -- Ciclo concluido: todas as organizacoes atenderam o erasure espelhado.
  IF _req.status = 'pending'
     AND coalesce(array_length(_req.dsar_request_ids, 1), 0) > 0
     AND _pendentes = 0 THEN
    UPDATE public.account_deletion_requests
       SET status = 'completed', completed_at = now(), updated_at = now()
     WHERE id = _req.id AND status = 'pending'
    RETURNING * INTO _req;
  END IF;

  RETURN jsonb_build_object(
    'status', _req.status,
    'request_id', _req.id,
    'requested_at', _req.requested_at,
    'due_at', _req.due_at,
    'cancelled_at', _req.cancelled_at,
    'completed_at', _req.completed_at,
    'organizations_notified', coalesce(array_length(_req.dsar_request_ids, 1), 0),
    'organizations_pending', _pendentes,
    'days_remaining', GREATEST(ceil(extract(epoch FROM (_req.due_at - now())) / 86400)::integer, 0)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.my_account_deletion_request() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_account_deletion_request() TO authenticated;
