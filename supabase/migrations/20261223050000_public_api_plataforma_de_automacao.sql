-- G5: plataforma de automacao (Zapier / Make / n8n).
--
-- O que faltava para o app ser publicavel nessas plataformas nao era a UI: era
-- o contrato do trigger. `GET /events` devolve a pagina inteira num campo
-- `data`; o Zapier entrega UM item por chamada e nao expoe campo de array para
-- mapeamento. Estas RPCs fecham as tres pecas que o marketplace exige:
--   1. public_api_eventos_zapier  -> trigger de polling por LINHA, crescente
--   2. public_api_evento_assinatura / _desassinatura -> REST Hook (subscribe/unsubscribe)
--   3. public_api_evento_disparar_teste -> "Test trigger" com entrega real
--
-- Todas autenticam pela mesma chave (authenticate_api_key), entao valem a mesma
-- quota e o mesmo 401/429 da leitura.

-- Espelho de audit_logs com id MONOTONICO. `audit_logs.id` e UUID: paginar
-- por `created_at DESC, id DESC` pode perder linhas quando dois eventos caem
-- no mesmo microssegundo (o cursor e' o id da ultima linha, e um id sorteado
-- nao ordena pelo tempo). Como o trigger aqui e' CRESCENTE, um salto desses
-- perderia evento em silencio -- exatamente o tipo de perda que um Zap de CRM
-- nao percebe. `seq BIGSERIAL` da a ordem total e e' o cursor.
CREATE TABLE IF NOT EXISTS public.public_api_event_stream (
  seq          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  audit_id     UUID    NOT NULL UNIQUE,
  organization_id UUID,
  actor_id     UUID,
  table_name   TEXT,
  action       TEXT,
  record_id    UUID,
  new_data     JSONB,
  metadata     JSONB,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_public_api_event_stream_org_seq
  ON public.public_api_event_stream (organization_id, seq);

COMMENT ON TABLE public.public_api_event_stream IS
  'G5: events de audit_logs com ordem total (seq) para o trigger de polling do Zapier.';
COMMENT ON COLUMN public.public_api_event_stream.seq IS
  'Cursor do trigger: sempre crescente, nunca reaproveitado (IDENTITY).';

-- Preenchimento retroativo de 30 dias; o resto do historico nao interessa a um
-- trigger de automacao (o Zap so olha o que e' novo depois de ligado).
INSERT INTO public.public_api_event_stream
  (audit_id, organization_id, actor_id, table_name, action, record_id, new_data, metadata, created_at)
SELECT a.id, a.organization_id, a.actor_id, a.table_name, a.action::TEXT, a.record_id,
       a.new_data, a.metadata, a.created_at
  FROM public.audit_logs a
 WHERE a.created_at > now() - interval '30 days'
ON CONFLICT (audit_id) DO NOTHING;

-- O espelho e' alimentado por trigger: nenhum caminho de escrita do app precisa
-- saber que ele existe.
CREATE OR REPLACE FUNCTION public.public_api_event_stream_espelhar()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.public_api_event_stream
    (audit_id, organization_id, actor_id, table_name, action, record_id, new_data, metadata, created_at)
  VALUES (NEW.id, NEW.organization_id, NEW.actor_id, NEW.table_name, NEW.action::TEXT,
          NEW.record_id, NEW.new_data, NEW.metadata, NEW.created_at)
  ON CONFLICT (audit_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_public_api_event_stream_espelhar ON public.audit_logs;
CREATE TRIGGER trg_public_api_event_stream_espelhar
  AFTER INSERT ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.public_api_event_stream_espelhar();
-- Funcao de trigger nao e' chamavel por API: sem o revoke o replay a expunha a
-- anon (o default de CREATE FUNCTION e' EXECUTE para PUBLIC).
REVOKE EXECUTE ON FUNCTION public.public_api_event_stream_espelhar() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.public_api_event_stream ENABLE ROW LEVEL SECURITY;

-- Leitura so pelo painel da propria organizacao. Escrita nao existe: so o
-- trigger (SECURITY DEFINER) e service_role gravam.
DROP POLICY IF EXISTS "public_api_event_stream_select_org" ON public.public_api_event_stream;
CREATE POLICY "public_api_event_stream_select_org" ON public.public_api_event_stream
  FOR SELECT TO authenticated
  USING (organization_id IS NOT NULL AND public.is_org_member(organization_id, auth.uid()));

GRANT SELECT ON public.public_api_event_stream TO authenticated;
GRANT ALL ON public.public_api_event_stream TO service_role;
-- A sequencia do IDENTITY precisa de grant proprio para o service_role.
GRANT USAGE, SELECT ON SEQUENCE public.public_api_event_stream_seq_seq TO service_role;

-- ---------------------------------------------------------------------------
-- 1. Trigger de polling por linha
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.public_api_eventos_zapier(
  _key_hash     TEXT,
  _limit        INTEGER DEFAULT 25,
  _after        TEXT    DEFAULT NULL,
  _table_name   TEXT    DEFAULT NULL,
  _action       TEXT    DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

REVOKE EXECUTE ON FUNCTION public.public_api_eventos_zapier(TEXT, INTEGER, TEXT, TEXT, TEXT)
  FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.public_api_eventos_zapier(TEXT, INTEGER, TEXT, TEXT, TEXT)
  TO service_role;

-- ---------------------------------------------------------------------------
-- 2. REST Hook: assinar / desassinar
-- ---------------------------------------------------------------------------
-- Mesmo criterio de SSRF do webhook-dispatcher: so http(s) publico. Host de
-- loopback, .local/.internal/.localhost e endereco IP privado/link-local nao
-- entram -- a edge roda com service_role e alcancaria a rede interna.
CREATE OR REPLACE FUNCTION public.public_api_url_publica(_url TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, extensions
AS $$
DECLARE
  v_host TEXT;
  v_ip   INET;
BEGIN
  IF _url IS NULL OR length(_url) > 2048 OR _url !~* '^https?://' THEN
    RETURN false;
  END IF;
  -- IPv6 literal vem entre colchetes e o ":" interno nao separa porta.
  v_host := lower(split_part(regexp_replace(_url, '^[a-zA-Z]+://', ''), '/', 1));
  IF left(v_host, 1) = '[' THEN
    v_host := left(v_host, position(']' in v_host));
  ELSE
    v_host := split_part(v_host, ':', 1);
  END IF;

  IF v_host = '' OR v_host ~ '\.(local|internal|localdomain)$' OR v_host IN ('localhost', '[::1]') THEN
    RETURN false;
  END IF;

  -- `::1` sem colchetes e a forma devolvida pelo cast.
  BEGIN
    v_ip := btrim(v_host, '[]')::INET;
  EXCEPTION WHEN OTHERS THEN
    RETURN true;  -- nome de dominio: resolucao fica com o provedor
  END;
  RETURN NOT (
    v_ip <<= '10.0.0.0/8'::INET OR v_ip <<= '172.16.0.0/12'::INET OR
    v_ip <<= '192.168.0.0/16'::INET OR v_ip <<= '127.0.0.0/8'::INET OR
    v_ip <<= '169.254.0.0/16'::INET OR v_ip <<= '100.64.0.0/10'::INET OR
    v_ip <<= '0.0.0.0/8'::INET OR v_ip <<= '::1/128'::INET OR
    v_ip <<= 'fc00::/7'::INET OR v_ip <<= 'fe80::/10'::INET
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.public_api_url_publica(TEXT) FROM PUBLIC, authenticated, anon;

CREATE OR REPLACE FUNCTION public.public_api_evento_assinatura(
  _key_hash   TEXT,
  _url        TEXT,
  _table_name TEXT DEFAULT NULL,
  _action     TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth RECORD;
  v_id   UUID;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);
  IF v_auth.key_id IS NULL THEN RETURN jsonb_build_object('status', 401); END IF;
  IF v_auth.allowed IS NOT TRUE THEN
    RETURN jsonb_build_object('status', 429,
      'current_count', v_auth.current_count, 'reset_at', v_auth.reset_at);
  END IF;
  IF v_auth.organization_id IS NULL THEN
    RETURN jsonb_build_object('status', 400);
  END IF;

  IF NOT public.public_api_url_publica(_url) THEN
    RETURN jsonb_build_object('status', 400);
  END IF;

  -- Uma assinatura por (organizacao, url): o Zapier reenvia o subscribe ao
  -- religar um Zap e nao pode virar webhook duplicado. Reaproveita a tabela
  -- `webhooks` que o dispatcher ja consome (`webhook-dispatcher`, cron 1 min,
  -- HMAC com `secret`), em vez de criar um segundo caminho de entrega.
  SELECT id INTO v_id
    FROM public.webhooks
   WHERE organization_id = v_auth.organization_id
     AND url = _url
     AND deleted_at IS NULL
   LIMIT 1;

  IF v_id IS NOT NULL THEN
    UPDATE public.webhooks
       SET active = true, updated_at = now()
     WHERE id = v_id;
  ELSE
    INSERT INTO public.webhooks (user_id, organization_id, name, url, events, active)
    VALUES (
      v_auth.user_id,
      v_auth.organization_id,
      'API publica: ' || split_part(regexp_replace(_url, '^[a-zA-Z]+://', ''), '/', 1),
      _url,
      ARRAY['create', 'update', 'delete'],
      true
    )
    RETURNING id INTO v_id;
  END IF;

  RETURN jsonb_build_object(
    'status', 200,
    'assinatura', jsonb_build_object(
      'id', v_id,
      'url', _url,
      'table', _table_name,
      'action', _action
    ),
    'key_id', v_auth.key_id,
    'organization_id', v_auth.organization_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.public_api_evento_assinatura(TEXT, TEXT, TEXT, TEXT)
  FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.public_api_evento_assinatura(TEXT, TEXT, TEXT, TEXT) TO service_role;

CREATE OR REPLACE FUNCTION public.public_api_evento_desassinatura(
  _key_hash TEXT,
  _id       TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth RECORD;
  v_n    INTEGER;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);
  IF v_auth.key_id IS NULL THEN RETURN jsonb_build_object('status', 401); END IF;
  IF v_auth.allowed IS NOT TRUE THEN
    RETURN jsonb_build_object('status', 429,
      'current_count', v_auth.current_count, 'reset_at', v_auth.reset_at);
  END IF;
  IF v_auth.organization_id IS NULL THEN
    RETURN jsonb_build_object('status', 404);
  END IF;

  -- Desativa (nao apaga): o dispatcher deixa de entregar e o historico de
  -- entregas continua auditavel. Id malformado nao pode explodir a RPC.
  IF _id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN jsonb_build_object('status', 404, 'key_id', v_auth.key_id);
  END IF;

  UPDATE public.webhooks
     SET active = false, updated_at = now()
   WHERE id = _id::UUID
     AND organization_id = v_auth.organization_id
     AND deleted_at IS NULL;
  GET DIAGNOSTICS v_n = ROW_COUNT;

  RETURN jsonb_build_object(
    'status', CASE WHEN v_n > 0 THEN 200 ELSE 404 END,
    'key_id', v_auth.key_id,
    'organization_id', v_auth.organization_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.public_api_evento_desassinatura(TEXT, TEXT)
  FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.public_api_evento_desassinatura(TEXT, TEXT) TO service_role;

-- ---------------------------------------------------------------------------
-- 3. Test trigger: entrega real no webhook `test` da organizacao
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.public_api_evento_disparar_teste(_key_hash TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth RECORD;
  v_n    INTEGER := 0;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);
  IF v_auth.key_id IS NULL THEN RETURN jsonb_build_object('status', 401); END IF;
  IF v_auth.allowed IS NOT TRUE THEN
    RETURN jsonb_build_object('status', 429,
      'current_count', v_auth.current_count, 'reset_at', v_auth.reset_at);
  END IF;
  IF v_auth.organization_id IS NULL THEN
    RETURN jsonb_build_object('status', 404);
  END IF;

  -- Enfileira no MESMO formato que os triggers de evento gravam, para o
  -- dispatcher entregar com o mesmo HMAC e o mesmo retry.
  INSERT INTO public.webhook_deliveries
    (user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
  SELECT w.user_id,
         w.organization_id,
         w.id,
         'webhook.test',
         jsonb_build_object(
           'event', 'webhook.test',
           'sample', true,
           'data', jsonb_build_object(
             'message', 'Entrega de teste solicitada pela API publica.',
             'organization_id', w.organization_id
           ),
           'timestamp', now()
         ),
         'pending',
         now()
    FROM public.webhooks w
   WHERE w.organization_id = v_auth.organization_id
     AND w.active = true
     AND w.deleted_at IS NULL;
  GET DIAGNOSTICS v_n = ROW_COUNT;

  RETURN jsonb_build_object(
    'status', CASE WHEN v_n > 0 THEN 200 ELSE 404 END,
    'entregues', v_n,
    'key_id', v_auth.key_id,
    'organization_id', v_auth.organization_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.public_api_evento_disparar_teste(TEXT)
  FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.public_api_evento_disparar_teste(TEXT) TO service_role;
