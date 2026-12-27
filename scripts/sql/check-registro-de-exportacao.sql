-- E177 (I05-G7): so membro da empresa registra exportacao, e a linha guarda quem,
-- qual tela e quantas linhas. Termina em ROLLBACK.
BEGIN;

DO $guarda$
DECLARE
  _membro uuid := gen_random_uuid();
  _fora uuid := gen_random_uuid();
  _org uuid;
  _n integer;
BEGIN
  INSERT INTO auth.users (id, email)
  VALUES (_membro, 'e177a-' || _membro || '@teste.local'),
         (_fora, 'e177b-' || _fora || '@teste.local');
  INSERT INTO public.organizations (name, slug, owner_id)
  VALUES ('Guard E177', 'guard-e177-' || _membro, _membro) RETURNING id INTO _org;
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _membro, 'sdr') ON CONFLICT DO NOTHING;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', _membro, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _membro::text, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.registrar_exportacao(_org, 'empresas', 42);
  RESET ROLE;

  SELECT count(*) INTO _n FROM public.audit_logs
   WHERE organization_id = _org AND actor_id = _membro AND action = 'execute'
     AND metadata = '{"tipo":"exportacao_csv","tela":"empresas","linhas":42}'::jsonb;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU E177a: exportacao gravou % linha(s), esperado 1', _n;
  END IF;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', _fora, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _fora::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.registrar_exportacao(_org, 'empresas', 1);
    RAISE EXCEPTION 'FALHOU E177b: quem nao e da empresa registrou exportacao';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  IF has_function_privilege('anon', 'public.registrar_exportacao(uuid,text,integer)', 'execute') THEN
    RAISE EXCEPTION 'FALHOU E177c: visitante anonimo executa registrar_exportacao';
  END IF;

  RAISE NOTICE 'OK: registro de exportacao';
END;
$guarda$;

ROLLBACK;
