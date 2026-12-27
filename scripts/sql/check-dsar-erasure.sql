-- Prova executavel da exportacao e do apagamento de titular (LGPD art. 18 II e VI).
-- Roda tudo dentro de uma transacao e desfaz no fim (ROLLBACK): nao persiste dado.
-- Uso: psql -v ON_ERROR_STOP=1 -f scripts/sql/check-dsar-erasure.sql
\set ON_ERROR_STOP 1

BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'qa-admin-dsar@exemplo.com'),
  ('a0000000-0000-4000-8000-000000000002', 'qa-viewer-dsar@exemplo.com');

INSERT INTO public.organizations (id, name, slug, owner_id)
VALUES ('b0000000-0000-4000-8000-000000000001', 'QA DSAR', 'qa-dsar-check', 'a0000000-0000-4000-8000-000000000001');

INSERT INTO public.organization_members (organization_id, user_id, role)
VALUES ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'viewer')
ON CONFLICT DO NOTHING;

-- Titular com PII em duas tabelas, incluindo uma coluna GENERATED (linkedin_public_id).
INSERT INTO public.stakeholders (organization_id, user_id, full_name, email, phone)
VALUES (
  'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
  'Titular QA', 'qa-dsar-titular@exemplo.com', '+5511999990000'
);

INSERT INTO public.lusha_contacts (organization_id, user_id, full_name, lusha_company_name, email, phone_raw, linkedin_url, raw_lusha_payload)
VALUES (
  'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Titular QA', 'QA Ltda',
  'qa-dsar-titular@exemplo.com', '+5511999990000', 'https://www.linkedin.com/in/titular-qa/',
  '{"email":"qa-dsar-titular@exemplo.com"}'::jsonb
);

-- Outra pessoa na mesma organizacao: nao pode sair na exportacao do titular.
INSERT INTO public.stakeholders (organization_id, user_id, full_name, email)
VALUES (
  'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
  'Outra Pessoa', 'qa-dsar-outra@exemplo.com'
);

SELECT set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001"}', true);

-- Exportacao (antes de apagar): o pedido de acesso devolve o dado do titular.
DO $$
DECLARE
  _r jsonb;
  _req uuid;
BEGIN
  _req := public.create_dsar_request(
    'b0000000-0000-4000-8000-000000000001', 'access', 'qa-dsar-titular@exemplo.com', 'Titular QA'
  );
  _r := public.fulfill_dsar_request(
    'b0000000-0000-4000-8000-000000000001', _req, 'check automatizado'
  )->'result';

  IF jsonb_array_length(_r->'stakeholders') IS DISTINCT FROM 1
     OR _r->'stakeholders'->0->>'email' IS DISTINCT FROM 'qa-dsar-titular@exemplo.com'
     OR jsonb_array_length(_r->'lusha_contacts') IS DISTINCT FROM 1
     OR _r->'lusha_contacts'->0->>'email' IS DISTINCT FROM 'qa-dsar-titular@exemplo.com' THEN
    RAISE EXCEPTION 'exportacao nao trouxe exatamente o dado do titular: %', _r;
  END IF;

  RAISE NOTICE 'exportacao concluida com o dado do titular';
END;
$$;

DO $$
DECLARE
  _r jsonb;
  _n int;
  _req uuid;
BEGIN
  _req := public.create_dsar_request(
    'b0000000-0000-4000-8000-000000000001', 'erasure', 'qa-dsar-titular@exemplo.com', 'Titular QA'
  );
  _r := public.fulfill_dsar_request(
    'b0000000-0000-4000-8000-000000000001', _req, 'check automatizado'
  );

  IF _r->>'status' <> 'completed' THEN
    RAISE EXCEPTION 'pedido nao concluido: %', _r;
  END IF;

  IF (_r->'result'->'counts'->>'stakeholders')::int < 1 THEN
    RAISE EXCEPTION 'stakeholder nao pseudonimizado: %', _r->'result';
  END IF;
  IF (_r->'result'->'counts'->>'lusha_contacts')::int < 1 THEN
    RAISE EXCEPTION 'lusha_contact nao pseudonimizado: %', _r->'result';
  END IF;

  SELECT count(*) INTO _n FROM public.data_subject_requests
   WHERE id = _req AND status = 'completed' AND completed_at IS NOT NULL;
  IF _n <> 1 THEN RAISE EXCEPTION 'pedido nao marcado como completed'; END IF;

  SELECT count(*) INTO _n FROM public.stakeholders
   WHERE organization_id = 'b0000000-0000-4000-8000-000000000001'
     AND email LIKE '%@erased.invalid' AND full_name LIKE 'erased-%' AND phone IS NULL;
  IF _n <> 1 THEN RAISE EXCEPTION 'PII do stakeholder continua visivel'; END IF;

  SELECT count(*) INTO _n FROM public.lusha_contacts
   WHERE organization_id = 'b0000000-0000-4000-8000-000000000001'
     AND email LIKE '%@erased.invalid'
     AND coalesce(phone_raw, '') = ''
     AND coalesce(linkedin_url, '') = ''
     AND linkedin_public_id IS NULL
     AND raw_lusha_payload = '{}'::jsonb
     AND raw_leadcontact_email = '{}'::jsonb
     AND raw_leadcontact_phone = '{}'::jsonb;
  IF _n <> 1 THEN RAISE EXCEPTION 'PII do contato Lusha continua visivel (ou coluna gerada nao acompanhou)'; END IF;

  SELECT count(*) INTO _n FROM public.audit_logs
   WHERE organization_id = 'b0000000-0000-4000-8000-000000000001'
     AND actor_id = 'a0000000-0000-4000-8000-000000000001'
     AND table_name = 'data_subject_requests'
     AND action = 'execute'::public.audit_action
     AND metadata->>'audit_kind' = 'dsar.erasure';
  IF _n <> 1 THEN RAISE EXCEPTION 'trilha do apagamento ausente (audit_kind=dsar.erasure)'; END IF;

  RAISE NOTICE 'apagamento concluido e auditado';
END;
$$;

-- Viewer nao pode apagar dado de titular.
SELECT set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000002"}', true);

DO $$
BEGIN
  PERFORM public.erase_subject_data(
    'b0000000-0000-4000-8000-000000000001', 'qa-dsar-titular@exemplo.com', NULL::uuid, 'viewer tentando'
  );
  RAISE EXCEPTION 'viewer conseguiu apagar dados de titular';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'viewer barrado corretamente';
END;
$$;

-- Viewer tambem nao pode exportar.
DO $$
BEGIN
  PERFORM public.export_subject_data(
    'b0000000-0000-4000-8000-000000000001', 'qa-dsar-titular@exemplo.com'
  );
  RAISE EXCEPTION 'viewer conseguiu exportar dados de titular';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'viewer barrado na exportacao';
END;
$$;

-- Anonimo nao pode apagar dado de titular. Precisa do papel `anon`: sem sessao e
-- como `postgres`, a funcao trata a chamada como a rotina de servico (A-157).
SELECT set_config('request.jwt.claims', '', true);

DO $$
BEGIN
  SET LOCAL ROLE anon;
  PERFORM public.erase_subject_data(
    'b0000000-0000-4000-8000-000000000001', 'qa-dsar-titular@exemplo.com', NULL::uuid, 'anonimo tentando'
  );
  RAISE EXCEPTION 'anonimo conseguiu apagar dados de titular';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'anonimo barrado corretamente (sem permissao de executar)';
END;
$$;

-- Exclusao de conta pelo proprio titular: so o pedido vencido e executado.
INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-000000000003', 'qa-conta-vencida@exemplo.com'),
  ('a0000000-0000-4000-8000-000000000004', 'qa-conta-noprazo@exemplo.com'),
  ('a0000000-0000-4000-8000-000000000005', 'qa-conta-cancelada@exemplo.com');

INSERT INTO public.organization_members (organization_id, user_id, role)
SELECT 'b0000000-0000-4000-8000-000000000001', id, 'viewer' FROM auth.users
 WHERE email LIKE 'qa-conta-%@exemplo.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.stakeholders (organization_id, user_id, full_name, email)
SELECT 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'QA Conta', email
  FROM auth.users WHERE email LIKE 'qa-conta-%@exemplo.com';

DO $$
DECLARE
  _u record;
BEGIN
  FOR _u IN SELECT id, email FROM auth.users WHERE email LIKE 'qa-conta-%@exemplo.com' LOOP
    PERFORM set_config('request.jwt.claims', json_build_object('sub', _u.id)::text, true);
    PERFORM public.request_account_deletion('EXCLUIR MINHA CONTA');
    IF _u.email = 'qa-conta-cancelada@exemplo.com' THEN
      PERFORM public.cancel_account_deletion();
    END IF;
  END LOOP;
  PERFORM set_config('request.jwt.claims', '', true);
END;
$$;

-- O cancelado tambem fica com o prazo vencido: so o cancelamento o protege.
UPDATE public.account_deletion_requests SET due_at = now() - interval '1 day'
 WHERE subject_email IN ('qa-conta-vencida@exemplo.com', 'qa-conta-cancelada@exemplo.com');

-- Sem sessao de usuario, como o cron diario.
DO $$
DECLARE
  _r jsonb;
  _estado text;
BEGIN
  _r := public.process_due_account_deletions();
  IF (_r->>'errors')::int <> 0 THEN
    RAISE EXCEPTION 'rotina de vencidos falhou: %', _r->'error_detail';
  END IF;

  SELECT string_agg(format('%s: conta=%s pedido=%s dado=%s',
           split_part(a.subject_email, '@', 1), a.status, d.status,
           CASE
             WHEN s.email LIKE '%@erased.invalid' AND s.full_name LIKE 'erased-%' THEN 'apagado'
             WHEN s.email = a.subject_email AND s.full_name = 'QA Conta' THEN 'intacto'
             ELSE 'parcial'
           END), '; ' ORDER BY a.subject_email)
    INTO _estado
    FROM public.account_deletion_requests a
    JOIN public.data_subject_requests d
      ON d.subject_user_id = a.user_id AND d.organization_id = 'b0000000-0000-4000-8000-000000000001'
    JOIN auth.users u ON u.id = a.user_id
    JOIN public.stakeholders s
      ON s.organization_id = d.organization_id
     AND (s.email = u.email OR s.email = public.dsar_token(u.email) || '@erased.invalid')
   WHERE a.subject_email LIKE 'qa-conta-%@exemplo.com';

  IF _estado IS DISTINCT FROM
     'qa-conta-cancelada: conta=cancelled pedido=rejected dado=intacto; '
     'qa-conta-noprazo: conta=pending pedido=pending dado=intacto; '
     'qa-conta-vencida: conta=completed pedido=completed dado=apagado' THEN
    RAISE EXCEPTION 'exclusao por vencimento divergente: %', _estado;
  END IF;

  RAISE NOTICE 'exclusao executada so no pedido vencido';
END;
$$;

SELECT 'TODOS OS TESTES PASSARAM' AS resultado;

ROLLBACK;