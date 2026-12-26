-- Versao de contrato por webhook (etapa do contrato de entrada, 26/12/2026).
--
-- Para que serve: o corpo que sai para o integrado tem duas formas conviventes
-- (`docs/contrato-de-entrada.md`, secao "Saida (webhooks)"):
--   v1 = { event, data, timestamp }
--   v2 = { contract_version, id, type, occurred_at, organization_id, data }
-- Sem esta coluna, `versaoDoWebhook` (supabase/functions/_shared/contrato-versao.ts)
-- cai no padrao da politica e TODO webhook fica preso na v1. Com ela, cada
-- cadastro escolhe a sua, e da para migrar um integrado de cada vez.
--
-- Por que nao muda nada hoje: `NOT NULL DEFAULT 'v1'` deixa todos os cadastros
-- existentes em v1, que e exatamente o que eles ja recebiam. Quem quiser a v2
-- atualiza a linha dele.
--
-- Como voltar atras (nao perde dado de negocio, so a escolha de versao):
--   ALTER TABLE public.webhooks DROP COLUMN IF EXISTS contract_version;
--
-- Idempotente: pode rodar duas vezes.

ALTER TABLE public.webhooks
  ADD COLUMN IF NOT EXISTS contract_version text NOT NULL DEFAULT 'v1';

-- A lista fica trancada no banco tambem: valor fora dela e erro na escrita, em
-- vez de virar "padrao" em silencio na hora do disparo.
do $contract_version$
begin
  if not exists (
    select 1
      from pg_constraint
     where conrelid = 'public.webhooks'::regclass
       and conname = 'webhooks_contract_version_check'
  ) then
    alter table public.webhooks
      add constraint webhooks_contract_version_check
      check (contract_version in ('v1', 'v2'));
  end if;
end
$contract_version$;

comment on column public.webhooks.contract_version is
  'Forma do corpo enviado ao integrado: v1 (legado) ou v2. Lida por versaoDoWebhook em _shared/contrato-versao.ts; ver docs/contrato-de-entrada.md.';

-- ── O envelope, num lugar so ────────────────────────────────────────────────
-- Espelho exato de `envelopeDoEvento` (supabase/functions/_shared/contrato-versao.ts).
-- Quem monta o corpo e o banco (trigger de evento e disparo de teste da API
-- publica), entao a forma precisa existir aqui tambem. Teste de paridade das
-- chaves: supabase/functions/_shared/__tests__/envelope-no-banco.test.ts.
--   v1: { event, data, timestamp }                      -- exatamente 3 chaves
--   v2: { contract_version, id, type, occurred_at, organization_id, data }
CREATE OR REPLACE FUNCTION public.webhook_envelope(
  _contract_version text,
  _delivery_id      uuid,
  _event            text,
  _data             jsonb,
  _organization_id  uuid,
  _occurred_at      timestamptz
)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN coalesce(lower(btrim(_contract_version)), 'v1') = 'v2' THEN
      jsonb_build_object(
        'contract_version', 'v2',
        'id',               _delivery_id,
        'type',             _event,
        'occurred_at',      _occurred_at,
        'organization_id',  _organization_id,
        'data',             _data
      )
    ELSE
      jsonb_build_object(
        'event',     _event,
        'data',      _data,
        'timestamp', _occurred_at
      )
  END;
$$;

REVOKE EXECUTE ON FUNCTION public.webhook_envelope(text, uuid, text, jsonb, uuid, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.webhook_envelope(text, uuid, text, jsonb, uuid, timestamptz)
  TO service_role;

comment on function public.webhook_envelope(text, uuid, text, jsonb, uuid, timestamptz) is
  'Corpo do evento na versao de contrato do webhook. Espelha envelopeDoEvento em _shared/contrato-versao.ts.';

-- ── Trigger de evento: um corpo por webhook, na versao dele ─────────────────
-- Redefinicao de 20261224180000; muda SO a montagem do corpo, que sai de fora
-- do laco (um corpo para todos) para dentro (um corpo por cadastro). O resto
-- continua igual: so webhook ativo, fora da lixeira e inscrito no evento.
-- A v2 precisa do id da entrega DENTRO do corpo (idempotencia de quem recebe),
-- por isso o id passa a ser gerado antes do INSERT em vez de vir do DEFAULT.
CREATE OR REPLACE FUNCTION public.enqueue_webhook_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event    text;
  v_data     jsonb;
  v_user_id  uuid;
  v_org_id   uuid;
  v_quando   timestamptz := now();
  v_entrega  uuid;
  wh         record;
BEGIN
  v_event := TG_TABLE_NAME || '.' || lower(TG_OP);
  IF TG_OP = 'DELETE' THEN
    v_user_id := OLD.user_id;
    v_org_id  := OLD.organization_id;
    v_data    := to_jsonb(OLD);
  ELSE
    v_user_id := NEW.user_id;
    v_org_id  := NEW.organization_id;
    v_data    := to_jsonb(NEW);
  END IF;

  FOR wh IN
    SELECT id, contract_version FROM public.webhooks
    WHERE user_id = v_user_id
      AND organization_id = v_org_id
      AND active = true
      AND deleted_at IS NULL
      AND v_event = ANY(events)
  LOOP
    v_entrega := gen_random_uuid();
    INSERT INTO public.webhook_deliveries
      (id, user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
    VALUES (
      v_entrega, v_user_id, v_org_id, wh.id, v_event,
      public.webhook_envelope(wh.contract_version, v_entrega, v_event, v_data, v_org_id, v_quando),
      'pending', now()
    );
  END LOOP;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;

-- ── Disparo de teste da API publica: mesma versao do evento de verdade ──────
-- Redefinicao de 20261223050000. Sem isto, quem acabou de pedir a v2 recebia o
-- teste em v1 e concluia que a troca nao funcionou. Muda SO o corpo; o 401/429/
-- 404, a contagem e os grants seguem iguais.
CREATE OR REPLACE FUNCTION public.public_api_evento_disparar_teste(_key_hash TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth   RECORD;
  v_n      INTEGER := 0;
  v_quando timestamptz := now();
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
  WITH alvo AS (
    SELECT w.user_id, w.organization_id, w.id, w.contract_version,
           gen_random_uuid() AS entrega
      FROM public.webhooks w
     WHERE w.organization_id = v_auth.organization_id
       AND w.active = true
       AND w.deleted_at IS NULL
  )
  INSERT INTO public.webhook_deliveries
    (id, user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
  SELECT a.entrega, a.user_id, a.organization_id, a.id, 'webhook.test',
         public.webhook_envelope(
           a.contract_version, a.entrega, 'webhook.test',
           jsonb_build_object(
             'message', 'Entrega de teste solicitada pela API publica.',
             'organization_id', a.organization_id,
             'sample', true
           ),
           a.organization_id, v_quando
         ),
         'pending', now()
    FROM alvo a;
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
