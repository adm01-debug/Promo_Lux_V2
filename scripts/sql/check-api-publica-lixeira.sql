-- E169 (Q04-J8, Q04-J9): API publica, lixeira e consulta administrativa.
-- Termina em ROLLBACK.
BEGIN;

DO $guarda$
DECLARE
  _admin uuid := gen_random_uuid();
  _colega uuid := gen_random_uuid();
  _org uuid;
  _empresa uuid;
  _etapa uuid;
  _aviso uuid;
  _hash text := 'guard-e169-' || gen_random_uuid();
  _recurso text;
  _r jsonb;
  _n integer;
BEGIN
  INSERT INTO auth.users (id, email)
  VALUES (_admin, 'e169a-' || _admin || '@teste.local'),
         (_colega, 'e169b-' || _colega || '@teste.local');
  INSERT INTO public.organizations (name, slug, owner_id)
  VALUES ('Guard E169', 'guard-e169-' || _admin, _admin) RETURNING id INTO _org;
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _admin, 'admin'), (_org, _colega, 'sdr') ON CONFLICT DO NOTHING;
  INSERT INTO public.api_keys (user_id, organization_id, name, prefix, key_hash)
  VALUES (_admin, _org, 'guard-e169', 'e169', _hash);

  -- Um item vivo de cada usuario e um na lixeira, em cada recurso da API.
  INSERT INTO public.companies (organization_id, user_id, name)
  VALUES (_org, _admin, 'viva do admin') RETURNING id INTO _empresa;
  INSERT INTO public.companies (organization_id, user_id, name)
  VALUES (_org, _colega, 'viva do colega');
  INSERT INTO public.companies (organization_id, user_id, name, deleted_at)
  VALUES (_org, _colega, 'apagada', now());
  INSERT INTO public.deal_stages (organization_id, user_id, name)
  VALUES (_org, _admin, 'guard-e169') RETURNING id INTO _etapa;
  INSERT INTO public.deals (organization_id, user_id, stage_id, title, deleted_at)
  VALUES (_org, _admin, _etapa, 'viva do admin', NULL),
         (_org, _colega, _etapa, 'viva do colega', NULL),
         (_org, _colega, _etapa, 'apagada', now());
  INSERT INTO public.stakeholders (organization_id, user_id, company_id, full_name, deleted_at)
  VALUES (_org, _admin, _empresa, 'vivo do admin', NULL),
         (_org, _colega, _empresa, 'vivo do colega', NULL),
         (_org, _colega, _empresa, 'apagado', now());

  FOREACH _recurso IN ARRAY ARRAY['companies', 'deals', 'stakeholders'] LOOP
    _r := public.public_api_list(_hash, _recurso)::jsonb;
    IF _r ->> 'status' <> '200' OR (_r ->> 'total')::int <> 2
       OR (SELECT count(DISTINCT i ->> 'user_id') FROM jsonb_array_elements(_r -> 'items') i) <> 2
       OR EXISTS (SELECT 1 FROM jsonb_array_elements(_r -> 'items') i WHERE i ->> 'deleted_at' IS NOT NULL) THEN
      RAISE EXCEPTION 'FALHOU E169a: lista de % devia ter os 2 vivos da empresa: %', _recurso, _r;
    END IF;
  END LOOP;

  -- Excluir a empresa esconde os contatos dela.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _admin, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
  UPDATE public.companies SET deleted_at = now() WHERE id = _empresa;
  IF (public.public_api_list(_hash, 'stakeholders')::jsonb ->> 'total')::int <> 0 THEN
    RAISE EXCEPTION 'FALHOU E169b: contato de empresa excluida continua na API';
  END IF;

  -- Tentativa de cruzar organizacao grava uma linha de auditoria.
  PERFORM public.record_org_violation(_org, '{"origem":"guard-e169"}'::jsonb);
  SELECT count(*) INTO _n FROM public.audit_logs
   WHERE table_name = '__org_violation' AND actor_id = _admin AND organization_id = _org;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU E169c: record_org_violation gravou % linha(s)', _n;
  END IF;

  -- Recomendacao de retentativa: so o administrador dispensa.
  INSERT INTO public.retry_policy_advisories
    (organization_id, current_policy, candidate_policy, observed_success_rate,
     candidate_success_rate, candidate_dlq_rate, improvement_pp, confidence, sample_size)
  VALUES (_org, '{}', '{}', 0, 0, 0, 0, 0, 1)
  RETURNING id INTO _aviso;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _colega, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _colega::text, true);
  BEGIN
    PERFORM public.dismiss_retry_advisory(_aviso);
    RAISE EXCEPTION 'FALHOU E169d: quem nao e administrador dispensou a recomendacao';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _admin, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
  PERFORM public.dismiss_retry_advisory(_aviso);
  IF NOT EXISTS (SELECT 1 FROM public.retry_policy_advisories
                  WHERE id = _aviso AND dismissed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'FALHOU E169e: dismiss_retry_advisory nao gravou dismissed_at';
  END IF;

  -- Consulta administrativa: SELECT passa; DELETE nao, nem escondido num WITH.
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  SET LOCAL ROLE service_role;
  PERFORM public.run_readonly_query('select 1');
  BEGIN
    PERFORM public.run_readonly_query('delete from public.companies');
    RAISE EXCEPTION 'FALHOU E169f: a consulta administrativa aceitou DELETE';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  -- A mensagem tem de ser a da lista negativa: sem ela a recusa viria so da
  -- permissao do papel de leitura.
  BEGIN
    PERFORM public.run_readonly_query('with d as (delete from public.companies returning id) select * from d');
    RAISE EXCEPTION 'FALHOU E169g: a consulta administrativa aceitou WITH ... DELETE';
  EXCEPTION WHEN insufficient_privilege THEN
    IF SQLERRM NOT LIKE '%escrita ou DDL%' THEN
      RAISE EXCEPTION 'FALHOU E169g: WITH ... DELETE passou pela lista negativa (%)', SQLERRM;
    END IF;
  END;
  RESET ROLE;

  RAISE NOTICE 'OK: API publica, lixeira e consulta administrativa';
END;
$guarda$;

ROLLBACK;
