-- =============================================================================
-- Guarda de comportamento — portoes de autenticacao (A-131)
-- =============================================================================
-- A auditoria 12 (A-131) apontou que o limite de tentativas de login e o
-- segundo fator do administrador nao tinham teste nenhum: so' existia teste de
-- tela (`mfa-policy.test.ts`) e de redirecionamento (`safe-next-path.test.ts`).
-- Nenhum deles toca as funcoes que de fato barram o acesso.
--
-- Este script exercita as tres funcoes no banco e falha (exit != 0) se o
-- comportamento mudar:
--   1. public.check_auth_rate_limit(text, integer, integer)
--   2. public.check_auth_rate_limit_distinct_ips(text, text, integer)
--   3. public.aal2_quando_mfa_obrigatorio()
--
-- Roda dentro de uma transacao que termina em ROLLBACK: nada do que ele escreve
-- sobrevive, entao e' seguro apontar para qualquer banco de teste. `now()` e'
-- fixo dentro da transacao, o que e' exatamente o que permite simular a janela
-- mexendo em `last_attempt` em vez de esperar 15 minutos.
--
-- Uso: psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f scripts/sql/check-auth-gates.sql
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_chave text := 'teste-a131@exemplo.com|203.0.113.7';
  v_r jsonb;
  v_locked_1 timestamptz;
  v_locked_2 timestamptz;
  v_erro text;
  v_i integer;
BEGIN
  -- ---------------------------------------------------------------------
  -- 1. check_auth_rate_limit — identificador vazio e' recusado (22023)
  -- ---------------------------------------------------------------------
  BEGIN
    PERFORM public.check_auth_rate_limit('   ', 5, 15);
    RAISE EXCEPTION 'FALHOU 1a: identificador em branco deveria ser recusado';
  EXCEPTION
    WHEN sqlstate '22023' THEN NULL;  -- esperado
  END;

  BEGIN
    PERFORM public.check_auth_rate_limit(NULL, 5, 15);
    RAISE EXCEPTION 'FALHOU 1b: identificador nulo deveria ser recusado';
  EXCEPTION
    WHEN sqlstate '22023' THEN NULL;  -- esperado
  END;

  -- ---------------------------------------------------------------------
  -- 2. As tentativas ate' o teto nao bloqueiam e contam uma a uma
  -- ---------------------------------------------------------------------
  FOR v_i IN 1..4 LOOP
    v_r := public.check_auth_rate_limit(v_chave, 5, 15);
    IF (v_r ->> 'attempts')::int <> v_i THEN
      RAISE EXCEPTION 'FALHOU 2a: tentativa % contou % (esperado %)',
        v_i, v_r ->> 'attempts', v_i;
    END IF;
    IF (v_r ->> 'locked')::boolean THEN
      RAISE EXCEPTION 'FALHOU 2b: bloqueou na tentativa % (teto e 5)', v_i;
    END IF;
    IF (v_r ->> 'remainingSec')::int <> 0 THEN
      RAISE EXCEPTION 'FALHOU 2c: tentativa % devolveu espera % sem bloqueio',
        v_i, v_r ->> 'remainingSec';
    END IF;
  END LOOP;

  -- ---------------------------------------------------------------------
  -- 3. A tentativa que atinge o teto bloqueia pela janela inteira
  -- ---------------------------------------------------------------------
  v_r := public.check_auth_rate_limit(v_chave, 5, 15);
  IF (v_r ->> 'attempts')::int <> 5 THEN
    RAISE EXCEPTION 'FALHOU 3a: quinta tentativa contou %', v_r ->> 'attempts';
  END IF;
  IF NOT (v_r ->> 'locked')::boolean THEN
    RAISE EXCEPTION 'FALHOU 3b: quinta tentativa nao bloqueou';
  END IF;
  IF (v_r ->> 'alreadyLocked')::boolean THEN
    RAISE EXCEPTION 'FALHOU 3c: quinta tentativa veio como bloqueio anterior';
  END IF;
  -- 15 min = 900 s; a funcao arredonda para cima.
  IF (v_r ->> 'remainingSec')::int NOT BETWEEN 890 AND 900 THEN
    RAISE EXCEPTION 'FALHOU 3d: espera devolvida foi % (esperado ~900)',
      v_r ->> 'remainingSec';
  END IF;

  SELECT locked_until INTO v_locked_1
    FROM public.auth_rate_limits WHERE identifier = v_chave;

  -- ---------------------------------------------------------------------
  -- 4. Request negada durante o bloqueio NAO estende o bloqueio
  --    (regressao da etapa 037: cada negativa somava 15 min e a conta
  --     ficava presa para sempre enquanto o atacante insistisse)
  -- ---------------------------------------------------------------------
  FOR v_i IN 1..3 LOOP
    v_r := public.check_auth_rate_limit(v_chave, 5, 15);
    IF NOT (v_r ->> 'alreadyLocked')::boolean THEN
      RAISE EXCEPTION 'FALHOU 4a: request % durante o bloqueio nao veio como alreadyLocked', v_i;
    END IF;
    IF (v_r ->> 'attempts')::int <> 5 THEN
      RAISE EXCEPTION 'FALHOU 4b: request % durante o bloqueio contou % tentativas',
        v_i, v_r ->> 'attempts';
    END IF;
  END LOOP;

  SELECT locked_until INTO v_locked_2
    FROM public.auth_rate_limits WHERE identifier = v_chave;
  IF v_locked_2 IS DISTINCT FROM v_locked_1 THEN
    RAISE EXCEPTION 'FALHOU 4c: bloqueio foi estendido de % para %', v_locked_1, v_locked_2;
  END IF;

  -- ---------------------------------------------------------------------
  -- 5. Passada a janela, o contador zera e a conta volta a tentar
  -- ---------------------------------------------------------------------
  UPDATE public.auth_rate_limits
     SET last_attempt = now() - interval '20 minutes',
         locked_until = now() - interval '5 minutes'
   WHERE identifier = v_chave;

  v_r := public.check_auth_rate_limit(v_chave, 5, 15);
  IF (v_r ->> 'attempts')::int <> 1 THEN
    RAISE EXCEPTION 'FALHOU 5a: depois da janela o contador ficou em %', v_r ->> 'attempts';
  END IF;
  IF (v_r ->> 'locked')::boolean OR (v_r ->> 'alreadyLocked')::boolean THEN
    RAISE EXCEPTION 'FALHOU 5b: depois da janela a conta continuou bloqueada';
  END IF;

  -- ---------------------------------------------------------------------
  -- 6. Espaco em volta e chave gigante caem na MESMA linha
  --    (left(btrim(...), 254): senao daria para furar o teto so' mudando
  --     o espacamento ou o tamanho do e-mail)
  -- ---------------------------------------------------------------------
  v_r := public.check_auth_rate_limit('  ' || v_chave || '  ', 5, 15);
  IF (v_r ->> 'attempts')::int <> 2 THEN
    RAISE EXCEPTION 'FALHOU 6a: chave com espaco criou contagem separada (%)',
      v_r ->> 'attempts';
  END IF;

  v_r := public.check_auth_rate_limit(rpad('x', 300, 'x'), 5, 15);
  IF (v_r ->> 'attempts')::int <> 1 THEN
    RAISE EXCEPTION 'FALHOU 6b: chave de 300 caracteres contou %', v_r ->> 'attempts';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.auth_rate_limits
     WHERE identifier = rpad('x', 254, 'x')
  ) THEN
    RAISE EXCEPTION 'FALHOU 6c: chave de 300 caracteres nao foi cortada em 254';
  END IF;

  -- ---------------------------------------------------------------------
  -- 7. Teto de identificadores distintos por IP
  -- ---------------------------------------------------------------------
  INSERT INTO public.auth_rate_limits (identifier, attempts, last_attempt)
  SELECT 'alvo' || g || '@exemplo.com|198.51.100.9', 1, now()
    FROM generate_series(1, 9) g;

  v_r := public.check_auth_rate_limit_distinct_ips('novo@exemplo.com', '198.51.100.9', 10);
  IF (v_r ->> 'exceeded')::boolean THEN
    RAISE EXCEPTION 'FALHOU 7a: 9 identificadores no mesmo IP ja estouraram o teto de 10';
  END IF;

  INSERT INTO public.auth_rate_limits (identifier, attempts, last_attempt)
  VALUES ('alvo10@exemplo.com|198.51.100.9', 1, now());

  v_r := public.check_auth_rate_limit_distinct_ips('novo@exemplo.com', '198.51.100.9', 10);
  IF NOT (v_r ->> 'exceeded')::boolean THEN
    RAISE EXCEPTION 'FALHOU 7b: 10 identificadores no mesmo IP nao estouraram o teto de 10';
  END IF;
  IF (v_r ->> 'distinct')::int <> 10 THEN
    RAISE EXCEPTION 'FALHOU 7c: contou % identificadores (esperado 10)', v_r ->> 'distinct';
  END IF;

  -- Linha velha nao conta: o teto e' por janela, nao historico.
  UPDATE public.auth_rate_limits
     SET last_attempt = now() - interval '20 minutes'
   WHERE identifier LIKE '%|198.51.100.9';

  v_r := public.check_auth_rate_limit_distinct_ips('novo@exemplo.com', '198.51.100.9', 10);
  IF (v_r ->> 'distinct')::int <> 0 THEN
    RAISE EXCEPTION 'FALHOU 7d: tentativas fora da janela ainda contam (%)',
      v_r ->> 'distinct';
  END IF;

  -- Sem IP confiavel o portao e' fail-open de proposito (o teto por
  -- identificador continua valendo); se isso mudar, o login quebra.
  FOR v_i IN 1..2 LOOP
    v_r := public.check_auth_rate_limit_distinct_ips(
      'novo@exemplo.com', CASE v_i WHEN 1 THEN 'unknown' ELSE '  ' END, 10);
    IF (v_r ->> 'exceeded')::boolean OR (v_r ->> 'distinct')::int <> 0 THEN
      RAISE EXCEPTION 'FALHOU 7e: IP desconhecido deixou de ser fail-open (%)', v_r;
    END IF;
  END LOOP;

  RAISE NOTICE 'OK: limite de tentativas de login (7 cenarios)';
END;
$$;

DO $$
DECLARE
  v_ok boolean;
BEGIN
  -- ---------------------------------------------------------------------
  -- 8. aal2_quando_mfa_obrigatorio — o segundo fator do administrador
  -- ---------------------------------------------------------------------
  DELETE FROM public.feature_flags WHERE flag_key = 'require_admin_mfa';

  -- Politica inexistente: a regra volta a ser so' o papel.
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated"}', true);
  SELECT public.aal2_quando_mfa_obrigatorio() INTO v_ok;
  IF NOT v_ok THEN
    RAISE EXCEPTION 'FALHOU 8a: sem a politica cadastrada o portao fechou';
  END IF;

  -- Politica desligada: idem, mesmo sem segundo fator na sessao.
  INSERT INTO public.feature_flags (flag_key, is_enabled, organization_id)
  VALUES ('require_admin_mfa', false, NULL);
  SELECT public.aal2_quando_mfa_obrigatorio() INTO v_ok;
  IF NOT v_ok THEN
    RAISE EXCEPTION 'FALHOU 8b: politica desligada fechou o portao';
  END IF;

  -- Politica ligada: senha sozinha (aal1) nao passa.
  UPDATE public.feature_flags SET is_enabled = true WHERE flag_key = 'require_admin_mfa';
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated","aal":"aal1"}', true);
  SELECT public.aal2_quando_mfa_obrigatorio() INTO v_ok;
  IF v_ok THEN
    RAISE EXCEPTION 'FALHOU 8c: sessao aal1 passou com a politica ligada — e a brecha da etapa 019';
  END IF;

  -- Politica ligada e nenhum claim de nivel: tambem nao passa.
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated"}', true);
  SELECT public.aal2_quando_mfa_obrigatorio() INTO v_ok;
  IF v_ok THEN
    RAISE EXCEPTION 'FALHOU 8d: sessao sem claim de nivel passou com a politica ligada';
  END IF;

  -- Politica ligada e segundo fator cumprido: passa.
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated","aal":"aal2"}', true);
  SELECT public.aal2_quando_mfa_obrigatorio() INTO v_ok;
  IF NOT v_ok THEN
    RAISE EXCEPTION 'FALHOU 8e: sessao aal2 foi barrada com a politica ligada';
  END IF;

  PERFORM set_config('request.jwt.claims', '', true);
  RAISE NOTICE 'OK: segundo fator do administrador (5 cenarios)';
END;
$$;

DO $$
BEGIN
  -- ---------------------------------------------------------------------
  -- 9. Quem pode chamar cada portao
  --    O limite de login so' e' chamado pela edge `auth-rate-limit` com
  --    credencial de servico; expor para `anon`/`authenticated` deixaria
  --    qualquer um inflar ou zerar o contador dos outros.
  -- ---------------------------------------------------------------------
  IF has_function_privilege('anon',
       'public.check_auth_rate_limit(text,integer,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 9a: anon pode executar check_auth_rate_limit';
  END IF;
  IF has_function_privilege('authenticated',
       'public.check_auth_rate_limit(text,integer,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 9b: authenticated pode executar check_auth_rate_limit';
  END IF;
  IF NOT has_function_privilege('service_role',
       'public.check_auth_rate_limit(text,integer,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 9c: service_role perdeu o acesso a check_auth_rate_limit';
  END IF;

  IF has_function_privilege('anon',
       'public.aal2_quando_mfa_obrigatorio()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 9d: anon pode executar aal2_quando_mfa_obrigatorio';
  END IF;
  IF NOT has_function_privilege('authenticated',
       'public.aal2_quando_mfa_obrigatorio()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 9e: authenticated perdeu o acesso a aal2_quando_mfa_obrigatorio (as policies dependem dele)';
  END IF;

  RAISE NOTICE 'OK: permissoes de execucao dos portoes';
END;
$$;

DO $$
DECLARE
  _tabela text;
  _faltando text[] := '{}'::text[];
BEGIN
  -- ---------------------------------------------------------------------
  -- 10. O segundo fator do admin precisa ser chamado por alguma policy
  --     A brecha A-009 era exatamente esta: a funcao existia, estava
  --     documentada como "MFA obrigatoria" e NENHUMA policy fora de
  --     feature_flags a chamava -- quem tinha a senha do admin convidava
  --     gente, trocava papel de membro e criava chave de API sem segundo
  --     fator, pela API direta.
  -- ---------------------------------------------------------------------
  FOREACH _tabela IN ARRAY ARRAY[
    'feature_flags', 'api_keys', 'ip_allowlist',
    'organization_invites', 'organization_members', 'organizations'
  ] LOOP
    IF NOT EXISTS (
      SELECT 1
        FROM pg_policy p
        JOIN pg_class c ON c.oid = p.polrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public'
         AND c.relname = _tabela
         AND p.polcmd <> 'r'
         AND (
           coalesce(pg_get_expr(p.polqual, p.polrelid), '') LIKE '%aal%'
           OR coalesce(pg_get_expr(p.polwithcheck, p.polrelid), '') LIKE '%aal%'
         )
    ) THEN
      _faltando := _faltando || _tabela;
    END IF;
  END LOOP;

  IF array_length(_faltando, 1) IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 10: escrita privilegiada sem exigencia de segundo fator em: %',
      array_to_string(_faltando, ', ');
  END IF;

  -- Sair da propria organizacao nao pode exigir segundo fator: prenderia a
  -- pessoa na organizacao.
  IF NOT EXISTS (
    SELECT 1
      FROM pg_policy p
      JOIN pg_class c ON c.oid = p.polrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname = 'organization_members'
       AND p.polcmd = 'd'
       AND pg_get_expr(p.polqual, p.polrelid) LIKE '%user_id = auth.uid()%'
  ) THEN
    RAISE EXCEPTION 'FALHOU 10b: auto-saida da organizacao deixou de ser permitida';
  END IF;

  RAISE NOTICE 'OK: segundo fator exigido nas 6 tabelas de escrita privilegiada';
END;
$$;

-- ---------------------------------------------------------------------------
-- 11. A matriz de permissoes decide as escritas de negocio (A-008)
-- ---------------------------------------------------------------------------
-- Antes da A-008 as escritas olhavam so' o papel (`has_org_role(..., 'sdr')`) e
-- a matriz que o admin edita na tela era enfeite. Aqui conferimos que cada
-- tabela de negocio pergunta a matriz em INSERT, UPDATE e DELETE.
DO $$
DECLARE
  _tabela text;
  _cmd    "char";
  _acao   text;
  _alvo   text;
  _recurso text;
  _faltando text[] := ARRAY[]::text[];
BEGIN
  -- E014: passos de automacao e fila do Instagram seguem o recurso do pai.
  FOR _tabela, _recurso IN SELECT * FROM (VALUES
    ('companies', 'companies'), ('stakeholders', 'stakeholders'), ('deals', 'deals'),
    ('campaigns', 'campaigns'), ('workflows', 'workflows'), ('scrape_jobs', 'scrape_jobs'),
    ('automation_steps', 'workflows'), ('instagram_scrape_queue', 'scrape_jobs')
  ) AS t(tabela, recurso) LOOP
    _alvo := '%has_permission(organization_id, auth.uid(), ' || quote_literal(_recurso) || '%';
    FOR _cmd, _acao IN SELECT * FROM (VALUES ('a'::"char", 'create'), ('w', 'update'), ('d', 'delete')) AS v(c, a) LOOP
      IF NOT EXISTS (
        SELECT 1
          FROM pg_policy p
          JOIN pg_class c ON c.oid = p.polrelid
          JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND c.relname = _tabela
           AND p.polcmd = _cmd
           -- E145: `(select auth.uid())` conta como `auth.uid()`.
           AND (
             replace(coalesce(pg_get_expr(p.polqual, p.polrelid), ''), '( SELECT auth.uid() AS uid)', 'auth.uid()') LIKE _alvo
             OR replace(coalesce(pg_get_expr(p.polwithcheck, p.polrelid), ''), '( SELECT auth.uid() AS uid)', 'auth.uid()') LIKE _alvo
           )
      ) THEN
        _faltando := _faltando || (_tabela || '/' || _acao);
      END IF;
    END LOOP;
  END LOOP;

  IF array_length(_faltando, 1) IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 11: escrita de negocio sem consultar a matriz de permissoes em: %',
      array_to_string(_faltando, ', ');
  END IF;

  -- O gatilho da lixeira tambem precisa perguntar a matriz, senao a policy
  -- libera e o gatilho recusa (foi assim que a A-008 quebrou da primeira vez).
  IF (SELECT prosrc FROM pg_proc WHERE proname = 'enforce_soft_delete_admin_only') NOT LIKE '%has_permission%' THEN
    RAISE EXCEPTION 'FALHOU 11b: gatilho da lixeira voltou a ignorar a matriz de permissoes';
  END IF;

  -- Nestas duas, nenhuma outra politica permissiva pode deixar a escrita passar
  -- so' por ser membro.
  IF EXISTS (
    SELECT 1 FROM pg_policy p
     WHERE p.polrelid IN ('public.automation_steps'::regclass, 'public.instagram_scrape_queue'::regclass)
       AND p.polcmd <> 'r'
       AND p.polpermissive
       AND p.polroles <> ARRAY[(SELECT oid FROM pg_roles WHERE rolname = 'service_role')]
       AND coalesce(pg_get_expr(p.polqual, p.polrelid), '')
           || coalesce(pg_get_expr(p.polwithcheck, p.polrelid), '') NOT LIKE '%has_permission(%'
  ) THEN
    RAISE EXCEPTION 'FALHOU 11c: automation_steps ou instagram_scrape_queue aceita escrita sem a matriz';
  END IF;

  RAISE NOTICE 'OK: matriz de permissoes decide as escritas das 8 tabelas';
END;
$$;

-- 11d. O que a E014 muda na pratica: leitura nao grava, operacao grava.
DO $$
DECLARE
  _org    uuid := 'e0140000-0000-4000-8000-000000000001';
  _dono   uuid := 'e0140000-0000-4000-8000-000000000002';
  _viewer uuid := 'e0140000-0000-4000-8000-000000000003';
  _sdr    uuid := 'e0140000-0000-4000-8000-000000000004';
  _ator   uuid;
  _linhas integer;
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  SELECT u, 'e014-' || u || '@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'
    FROM unnest(ARRAY[_dono, _viewer, _sdr]) AS u
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard E014', 'guard-e014', _dono);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _viewer, 'viewer'), (_org, _sdr, 'sdr') ON CONFLICT DO NOTHING;

  FOREACH _ator IN ARRAY ARRAY[_viewer, _sdr] LOOP
    PERFORM set_config('request.jwt.claim.sub', _ator::text, true);
    PERFORM set_config('request.jwt.claims',
      json_build_object('sub', _ator, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    IF _ator = _viewer THEN
      BEGIN
        INSERT INTO public.automation_steps (organization_id, name) VALUES (_org, 'e014');
        RAISE EXCEPTION 'FALHOU 11d: perfil de leitura gravou passo de automacao';
      EXCEPTION WHEN insufficient_privilege THEN NULL;  -- 42501: esperado
      END;
      BEGIN
        INSERT INTO public.instagram_scrape_queue (organization_id, target_type, target_value, config_hash)
        VALUES (_org, 'profile', 'e014', 'e014');
        RAISE EXCEPTION 'FALHOU 11d: perfil de leitura enfileirou coleta';
      EXCEPTION WHEN insufficient_privilege THEN NULL;
      END;
    ELSE
      INSERT INTO public.automation_steps (organization_id, name) VALUES (_org, 'e014');
      INSERT INTO public.instagram_scrape_queue (organization_id, target_type, target_value, config_hash)
      VALUES (_org, 'profile', 'e014', 'e014');
      DELETE FROM public.automation_steps WHERE organization_id = _org;
      GET DIAGNOSTICS _linhas = ROW_COUNT;
      IF _linhas <> 0 THEN
        RAISE EXCEPTION 'FALHOU 11d: sdr apagou passo de automacao sem permissao';
      END IF;
    END IF;
    RESET ROLE;
  END LOOP;

  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);
  RAISE NOTICE 'OK: perfil de leitura nao grava automacao nem raspagem';
END;
$$;

-- ---------------------------------------------------------------------------
-- 12. Exclusao reversivel passa pela API (A-228)
-- ---------------------------------------------------------------------------
-- `db.delete()` do front vira `UPDATE ... SET deleted_at = now()`. O PostgreSQL
-- exige que a linha resultante continue visivel pelas policies de SELECT; como
-- todas elas filtram `deleted_at IS NULL`, sem uma policy que enxergue a
-- lixeira o banco recusa a propria exclusao e o botao "Excluir" nao exclui
-- nada. Este bloco faz a exclusao de verdade, como o front faz.
DO $$
DECLARE
  _org   uuid := '0a008000-0000-4000-8000-00000000a228';
  _admin uuid := '0a008000-0000-4000-8000-00000000ad11';
  _emp   uuid := '0a008000-0000-4000-8000-00000000c001';
  _linhas integer;
  _tabela text;
  _faltando text[] := ARRAY[]::text[];
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (_admin, 'a228-admin@exemplo.com', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guarda A-228', 'guarda-a228', _admin)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _admin, 'admin')
  ON CONFLICT DO NOTHING;
  INSERT INTO public.companies (id, organization_id, user_id, name)
  VALUES (_emp, _org, _admin, 'Empresa da guarda A-228')
  ON CONFLICT (id) DO NOTHING;

  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated","aal":"aal2"}', true);

  UPDATE public.companies SET deleted_at = now() WHERE id = _emp;
  GET DIAGNOSTICS _linhas = ROW_COUNT;
  IF _linhas <> 1 THEN
    RAISE EXCEPTION 'FALHOU 12: admin da organizacao nao conseguiu mandar a empresa para a lixeira (linhas=%)', _linhas;
  END IF;

  SELECT count(*) INTO _linhas FROM public.companies WHERE id = _emp AND deleted_at IS NULL;
  IF _linhas <> 0 THEN
    RAISE EXCEPTION 'FALHOU 12b: empresa na lixeira continua aparecendo na listagem comum';
  END IF;

  RESET ROLE;

  FOREACH _tabela IN ARRAY ARRAY[
    'companies', 'deals', 'campaigns', 'workflows',
    'api_keys', 'webhooks', 'email_accounts', 'email_suppressions'
  ] LOOP
    IF NOT EXISTS (
      SELECT 1
        FROM pg_policy p
        JOIN pg_class c ON c.oid = p.polrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public'
         AND c.relname = _tabela
         AND p.polcmd = 'r'
         AND pg_get_expr(p.polqual, p.polrelid) LIKE '%deleted_at IS NOT NULL%'
    ) THEN
      _faltando := _faltando || _tabela;
    END IF;
  END LOOP;

  IF array_length(_faltando, 1) IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 12c: sem policy de leitura da lixeira (a exclusao pela API volta a falhar) em: %',
      array_to_string(_faltando, ', ');
  END IF;

  RAISE NOTICE 'OK: exclusao reversivel aceita pela API nas 8 tabelas com lixeira';
END;
$$;

-- ---------------------------------------------------------------------------
-- 13. Relatorio agendado so aponta para a propria organizacao (A-003)
-- ---------------------------------------------------------------------------
-- `send-scheduled-reports` roda com service_role e soma os numeros da
-- organizacao gravada na linha. Enquanto a policy de escrita conferia so
-- `user_id = auth.uid()`, qualquer autenticado podia gravar um agendamento
-- apontando para o cliente do lado e receber os numeros dele por e-mail.
DO $$
DECLARE
  _org_a uuid := '0a003000-0000-4000-8000-00000000000a';
  _org_b uuid := '0a003000-0000-4000-8000-00000000000b';
  _dono  uuid := '0a003000-0000-4000-8000-0000000000d1';
  _linhas integer;
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (_dono, 'a003-dono@exemplo.com', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.organizations (id, name, slug, owner_id) VALUES
    (_org_a, 'Guarda A-003 propria', 'guarda-a003-a', _dono),
    (_org_b, 'Guarda A-003 vizinha', 'guarda-a003-b', _dono)
  ON CONFLICT (id) DO NOTHING;
  -- Dono e membro SO da organizacao A.
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org_a, _dono, 'admin')
  ON CONFLICT DO NOTHING;
  DELETE FROM public.organization_members WHERE organization_id = _org_b AND user_id = _dono;

  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', _dono::text, true);
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated","aal":"aal2"}', true);

  -- Na propria organizacao: passa.
  INSERT INTO public.scheduled_reports (user_id, organization_id, name, metric, frequency, hour_utc, recipients)
  VALUES (_dono, _org_a, 'guarda a003 propria', 'conversion', 'weekly', 9, ARRAY['guarda@exemplo.com']);
  GET DIAGNOSTICS _linhas = ROW_COUNT;
  IF _linhas <> 1 THEN
    RAISE EXCEPTION 'FALHOU 13: membro nao conseguiu agendar relatorio da propria organizacao';
  END IF;

  -- Na organizacao do vizinho: tem de ser recusado pela RLS.
  BEGIN
    INSERT INTO public.scheduled_reports (user_id, organization_id, name, metric, frequency, hour_utc, recipients)
    VALUES (_dono, _org_b, 'guarda a003 vizinha', 'conversion', 'weekly', 9, ARRAY['guarda@exemplo.com']);
    RAISE EXCEPTION 'FALHOU 13b: agendamento apontando para organizacao de outro cliente foi aceito';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;  -- 42501: recusa esperada
  END;

  -- Mover um agendamento proprio para a organizacao do vizinho tambem nao pode.
  BEGIN
    UPDATE public.scheduled_reports SET organization_id = _org_b
     WHERE user_id = _dono AND name = 'guarda a003 propria';
    RAISE EXCEPTION 'FALHOU 13c: agendamento proprio pode ser movido para outra organizacao';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RESET ROLE;
  RAISE NOTICE 'OK: relatorio agendado preso a organizacao de quem agenda';
END;
$$;

-- ---------------------------------------------------------------------------
-- 14. Token da caixa de e-mail fora do alcance de quem e so membro (A-004)
-- ---------------------------------------------------------------------------
-- `email_accounts` guarda access_token/refresh_token do Gmail e do Microsoft, e
-- a policy de leitura libera a linha inteira para qualquer membro quando a caixa
-- e compartilhada. RLS e por linha; o que tira a coluna do alcance e privilegio
-- de COLUNA -- e privilegio de TABELA anula privilegio de coluna, por isso o
-- guard confere os dois lados.
DO $$
DECLARE
  _col text;
  _sem_grant text[] := ARRAY[]::text[];
BEGIN
  -- 1) Nada de privilegio de tabela para authenticated/anon nas tres operacoes
  --    que alcancam coluna (DELETE nao tem granularidade de coluna e fica).
  IF EXISTS (
    SELECT 1
      FROM information_schema.table_privileges
     WHERE table_schema = 'public'
       AND table_name = 'email_accounts'
       AND grantee IN ('authenticated', 'anon')
       AND privilege_type IN ('SELECT', 'INSERT', 'UPDATE')
  ) THEN
    RAISE EXCEPTION 'FALHOU 14: privilegio de TABELA em email_accounts devolvido a authenticated/anon -- isso reabre as colunas de token';
  END IF;

  -- 2) As duas colunas de segredo nao podem ter privilegio nenhum fora de
  --    service_role/postgres.
  IF EXISTS (
    SELECT 1
      FROM information_schema.column_privileges
     WHERE table_schema = 'public'
       AND table_name = 'email_accounts'
       AND column_name IN ('access_token', 'refresh_token')
       AND grantee IN ('authenticated', 'anon')
       AND privilege_type IN ('SELECT', 'INSERT', 'UPDATE')
  ) THEN
    RAISE EXCEPTION 'FALHOU 14b: authenticated/anon voltou a ter privilegio em access_token/refresh_token';
  END IF;

  -- 3) Preco da escolha: coluna nova nasce sem privilegio e some da API. Melhor
  --    descobrir aqui do que na tela.
  FOR _col IN
    SELECT c.column_name
      FROM information_schema.columns c
     WHERE c.table_schema = 'public'
       AND c.table_name = 'email_accounts'
       AND c.column_name NOT IN ('access_token', 'refresh_token')
       AND NOT EXISTS (
         SELECT 1
           FROM information_schema.column_privileges p
          WHERE p.table_schema = 'public'
            AND p.table_name = 'email_accounts'
            AND p.column_name = c.column_name
            AND p.grantee = 'authenticated'
            AND p.privilege_type = 'SELECT'
       )
  LOOP
    _sem_grant := _sem_grant || _col;
  END LOOP;

  IF array_length(_sem_grant, 1) IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 14c: coluna de email_accounts sem GRANT SELECT para authenticated (some da API): %',
      array_to_string(_sem_grant, ', ');
  END IF;

  RAISE NOTICE 'OK: token da caixa corporativa so com service_role';
END;
$$;

-- =============================================================================
-- 15) A-005: convite vale so para o e-mail convidado
-- -----------------------------------------------------------------------------
-- Criar convite exige e-mail valido; aceitar exige que a conta logada seja a
-- convidada; ler convite (e com ele o token) e so do admin da organizacao.
-- =============================================================================
DO $$
DECLARE
  _org uuid := gen_random_uuid();
  _admin uuid := gen_random_uuid();
  _membro uuid := gen_random_uuid();
  _convidado uuid := gen_random_uuid();
  _estranho uuid := gen_random_uuid();
  _token text := 'guard-a005-' || replace(gen_random_uuid()::text, '-', '');
  _n integer;
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (_admin, 'admin-a005@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
         (_membro, 'membro-a005@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
         (_convidado, 'convidado-a005@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
         (_estranho, 'estranho-a005@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');

  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard A-005', 'guard-a005-' || substr(_org::text, 1, 8), _admin);
  -- O dono ja entra como admin por gatilho da propria tabela; aqui so o membro.
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _membro, 'viewer');

  -- 1) Convite sem e-mail e recusado pela policy de INSERT.
  PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _admin::text, 'aal', 'aal2', 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    INSERT INTO public.organization_invites (organization_id, created_by, role, token)
    VALUES (_org, _admin, 'admin', _token || '-sem');
    RESET ROLE;
    RAISE EXCEPTION 'FALHOU 15: admin conseguiu criar convite sem e-mail -- o link volta a ser ao portador';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  -- 2) Convite com e-mail valido passa e chega normalizado.
  SET LOCAL ROLE authenticated;
  INSERT INTO public.organization_invites (organization_id, created_by, role, email, token)
  VALUES (_org, _admin, 'admin', '  Convidado-A005@Guard.Local ', _token);
  RESET ROLE;

  SELECT count(*) INTO _n
    FROM public.organization_invites
   WHERE token = _token AND email = 'convidado-a005@guard.local';
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 15b: e-mail do convite nao foi gravado normalizado (minuscula, sem espaco)';
  END IF;

  -- 3) Membro comum nao enxerga convite nenhum (nao alcanca o token).
  PERFORM set_config('request.jwt.claim.sub', _membro::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _membro::text, 'aal', 'aal2', 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO _n FROM public.organization_invites WHERE organization_id = _org;
  RESET ROLE;
  IF _n <> 0 THEN
    RAISE EXCEPTION 'FALHOU 15c: membro sem papel de admin esta lendo convites (e o token junto)';
  END IF;

  -- 4) Conta errada nao aceita.
  PERFORM set_config('request.jwt.claim.sub', _estranho::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _estranho::text, 'aal', 'aal2', 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.accept_org_invite(_token);
    RESET ROLE;
    RAISE EXCEPTION 'FALHOU 15d: conta diferente da convidada aceitou o convite';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  -- 5) A conta convidada aceita e vira membro com o papel do convite.
  PERFORM set_config('request.jwt.claim.sub', _convidado::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _convidado::text, 'aal', 'aal2', 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.accept_org_invite(_token);
  RESET ROLE;

  SELECT count(*) INTO _n
    FROM public.organization_members
   WHERE organization_id = _org AND user_id = _convidado AND role = 'admin';
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 15e: a conta convidada nao entrou na organizacao com o papel do convite';
  END IF;

  RAISE NOTICE 'OK: convite vale so para o e-mail convidado';
END;
$$;

-- =============================================================================
-- 16) A-006: download de export so do proprio arquivo
-- -----------------------------------------------------------------------------
-- `job_exports.file_url` e escrita pelo proprio usuario e o download usa a
-- service role. So o caminho canonico da propria linha pode caber na coluna.
-- =============================================================================
DO $$
DECLARE
  _org uuid := gen_random_uuid();
  _dono uuid := gen_random_uuid();
  _outro uuid := gen_random_uuid();
  _job uuid := gen_random_uuid();
  _exp uuid := gen_random_uuid();
  _canonico text;
  _n integer;
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (_dono, 'dono-a006@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
         (_outro, 'outro-a006@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard A-006', 'guard-a006-' || substr(_org::text, 1, 8), _dono);
  INSERT INTO public.scrape_jobs (id, organization_id, user_id, name, status)
  VALUES (_job, _org, _dono, 'Guard A-006', 'completed');
  INSERT INTO public.job_exports (id, job_id, user_id, organization_id, format, status)
  VALUES (_exp, _job, _dono, _org, 'csv', 'pending');

  _canonico := _dono::text || '/' || _job::text || '/' || _exp::text || '.csv';

  PERFORM set_config('request.jwt.claim.sub', _dono::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _dono::text, 'aal', 'aal2', 'role', 'authenticated')::text, true);

  -- 1) O caminho canonico tem de passar (senao a exportacao para de funcionar).
  SET LOCAL ROLE authenticated;
  UPDATE public.job_exports SET file_url = _canonico, status = 'completed' WHERE id = _exp;
  GET DIAGNOSTICS _n = ROW_COUNT;
  RESET ROLE;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 16: o dono nao consegue gravar o caminho canonico -- a exportacao quebra';
  END IF;

  -- 2) Apontar para o arquivo de outra pessoa tem de ser recusado.
  SET LOCAL ROLE authenticated;
  BEGIN
    UPDATE public.job_exports
       SET file_url = _outro::text || '/' || _job::text || '/' || _exp::text || '.csv'
     WHERE id = _exp;
    RESET ROLE;
    RAISE EXCEPTION 'FALHOU 16b: o dono apontou a propria exportacao para o arquivo de outra pessoa (A-006 de volta)';
  EXCEPTION
    WHEN insufficient_privilege OR check_violation THEN NULL;
  END;
  RESET ROLE;

  -- 3) Nem a service role escapa: a constraint vale para qualquer escrita.
  BEGIN
    UPDATE public.job_exports SET file_url = _outro::text || '/qualquer/coisa.csv' WHERE id = _exp;
    RAISE EXCEPTION 'FALHOU 16c: caminho fora do padrao aceito em escrita privilegiada -- falta a constraint job_exports_file_url_canonico';
  EXCEPTION
    WHEN check_violation THEN NULL;
  END;

  -- 4) A limpeza de retencao (file_url nulo) continua possivel.
  UPDATE public.job_exports SET file_url = NULL, status = 'expired' WHERE id = _exp;

  RAISE NOTICE 'OK: export so aponta para o proprio arquivo';
END;
$$;

-- =============================================================================
-- 17) A-015: vinculo removido ou desligado pelo AD nao conta mais
-- -----------------------------------------------------------------------------
-- Desde a A-008 as policias de escrita chamam `has_permission`. Se ela ler
-- `organization_members` sem filtrar `deleted_at`/`scim_active`, quem saiu da
-- empresa continua ESCREVENDO (sem nem enxergar, porque o SELECT usa
-- `is_org_member`). Este bloco prova os dois lados.
-- =============================================================================
DO $$
DECLARE
  _org uuid := gen_random_uuid();
  _dono uuid := gen_random_uuid();
  _gerente uuid := gen_random_uuid();
  _n integer;
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (_dono, 'dono-a015@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
         (_gerente, 'gerente-a015@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard A-015', 'guard-a015-' || substr(_org::text, 1, 8), _dono);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _gerente, 'manager');

  PERFORM set_config('request.jwt.claim.sub', _gerente::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _gerente::text, 'aal', 'aal2', 'role', 'authenticated')::text, true);

  -- 1) Vinculo vivo escreve (senao a correcao quebrou o uso normal).
  SET LOCAL ROLE authenticated;
  INSERT INTO public.companies (organization_id, user_id, name) VALUES (_org, _gerente, 'Guard A-015 viva');
  GET DIAGNOSTICS _n = ROW_COUNT;
  RESET ROLE;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 17: gerente ativo nao consegue criar empresa';
  END IF;

  -- 2) Vinculo na lixeira: sem papel, sem organizacao padrao, sem escrita.
  UPDATE public.organization_members SET deleted_at = now()
   WHERE organization_id = _org AND user_id = _gerente;

  IF public.has_permission(_org, _gerente, 'companies', 'create') THEN
    RAISE EXCEPTION 'FALHOU 17b: has_permission ainda da papel a vinculo removido -- quem saiu continua escrevendo';
  END IF;

  SET LOCAL ROLE authenticated;
  IF public.default_org_for_current_user() IS NOT NULL THEN
    RESET ROLE;
    RAISE EXCEPTION 'FALHOU 17c: default_org_for_current_user escolhe organizacao por vinculo morto';
  END IF;
  BEGIN
    INSERT INTO public.companies (organization_id, user_id, name) VALUES (_org, _gerente, 'Guard A-015 morta');
    RESET ROLE;
    RAISE EXCEPTION 'FALHOU 17d: vinculo removido conseguiu criar empresa';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  -- 3) Desligado pelo provedor de identidade (scim_active = false): igual.
  -- Tirar da lixeira e ato de admin (guard_soft_delete_apenas_admin), entao a
  -- sessao vira a do dono so para arrumar o cenario.
  PERFORM set_config('request.jwt.claim.sub', _dono::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _dono::text, 'aal', 'aal2', 'role', 'authenticated')::text, true);
  UPDATE public.organization_members SET deleted_at = NULL, scim_active = false
   WHERE organization_id = _org AND user_id = _gerente;
  IF public.has_permission(_org, _gerente, 'companies', 'update') THEN
    RAISE EXCEPTION 'FALHOU 17e: has_permission ainda da papel a quem o AD desligou';
  END IF;

  RAISE NOTICE 'OK: vinculo removido ou desligado nao escreve nem escolhe organizacao';
END;
$$;

-- =============================================================================
-- 18) A-011 / A-014: funcao privilegiada revalida a organizacao do chamador
-- -----------------------------------------------------------------------------
-- Checagem do CODIGO, nao do comportamento: `chamada_de_servico()` usa
-- `session_user`, e o guard roda como `postgres` (cron/migration), entao aqui
-- todo portao sairia liberado. O comportamento foi provado em sessao de login
-- separada (ver o commit da A-011); o que este bloco impede e a REMOCAO do
-- portao — que e como o furo voltaria.
-- =============================================================================
DO $$
DECLARE
  _esperado text[][] := ARRAY[
    ['compute_deal_prediction',        'is_org_member(v_deal.organization_id'],
    ['compute_lead_score',             'is_org_member(v_sh.organization_id'],
    ['touch_api_key',                  'chamada_de_servico()'],
    ['count_recent_org_violations',    'is_org_member(al.organization_id'],
    ['capture_db_health_snapshot',     'assert_service_or_platform_admin()'],
    ['fn_web_scrape_regression_check', 'assert_service_or_platform_admin()']
  ];
  _i integer;
  _src text;
BEGIN
  FOR _i IN 1 .. array_length(_esperado, 1) LOOP
    SELECT p.prosrc INTO _src
      FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.proname = _esperado[_i][1]
     LIMIT 1;

    IF _src IS NULL THEN
      RAISE EXCEPTION 'FALHOU 18: funcao % sumiu -- o portao da A-011 foi junto', _esperado[_i][1];
    END IF;

    IF position(_esperado[_i][2] IN _src) = 0 THEN
      RAISE EXCEPTION 'FALHOU 18b: % perdeu o portao "%" -- volta a servir dado de outra empresa pelo id',
        _esperado[_i][1], _esperado[_i][2];
    END IF;
  END LOOP;

  -- A trava estrita nao pode nascer fail-open como a checagem manual antiga.
  SELECT p.prosrc INTO _src
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.proname = 'assert_service_or_platform_admin';
  IF _src IS NULL THEN
    RAISE EXCEPTION 'FALHOU 18c: assert_service_or_platform_admin nao existe';
  END IF;
  IF _src ~ 'auth\.uid\(\) IS NOT NULL AND NOT' THEN
    RAISE EXCEPTION 'FALHOU 18d: a trava estrita voltou ao padrao fail-open (passa quando nao ha usuario)';
  END IF;

  -- `chamada_de_servico()` tem de devolver booleano de verdade: com NULL, um
  -- `IF NOT chamada_de_servico() AND NOT ...` nao dispara e o portao some calado.
  SELECT p.prosrc INTO _src
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.proname = 'chamada_de_servico';
  IF _src IS NULL OR position('coalesce(_jwt_role' IN _src) = 0 THEN
    RAISE EXCEPTION 'FALHOU 18e: chamada_de_servico() pode devolver NULL -- portao da A-011 ficaria inerte';
  END IF;

  RAISE NOTICE 'OK: portoes de organizacao nas 6 funcoes privilegiadas (checagem de codigo)';
END;
$$;

-- =============================================================================
-- 19) A-014 (parte 2): nenhuma funcao volta a checar permissao so quando ha usuario
-- -----------------------------------------------------------------------------
-- A checagem manual antiga (`IF auth.uid() IS NOT NULL AND NOT has_role(...)`)
-- so reclamava quando havia usuario logado: chamada sem usuario — cron quebrado,
-- edge sem token, conexao direta — passava direto. As 13 funcoes abaixo agora
-- usam a trava central, que fecha por padrao. Checagem de codigo pelo mesmo
-- motivo do bloco 18 (o guard roda como `postgres`, que e chamada de servico).
-- =============================================================================
DO $$
DECLARE
  _esperado text[][] := ARRAY[
    ['capture_api_latency_snapshots',           'assert_service_or_platform_admin()'],
    ['capture_circuit_breaker_snapshots',       'assert_service_or_platform_admin()'],
    ['capture_dlq_health_snapshots',            'assert_service_or_platform_admin()'],
    ['capture_instagram_dlq_health_snapshots',  'assert_service_or_platform_admin()'],
    ['capture_web_dlq_health_snapshots',        'assert_service_or_platform_admin()'],
    ['evaluate_api_latency_alerts',             'assert_service_or_platform_admin()'],
    ['evaluate_circuit_breaker_alerts',         'assert_service_or_platform_admin()'],
    ['evaluate_dlq_alerts',                     'assert_service_or_platform_admin()'],
    ['prune_api_latency_snapshots',             'assert_service_or_platform_admin()'],
    ['prune_dlq_health_snapshots',              'assert_service_or_platform_admin()'],
    ['prune_pg_net_health_snapshots',           'assert_service_or_platform_admin()'],
    ['reset_circuit_breaker',                   'assert_service_or_platform_admin()'],
    ['log_automation_event',                    'chamada_de_servico()']
  ];
  _i integer;
  _total integer;
  _sem_trava text;
  _frouxas text;
BEGIN
  FOR _i IN 1 .. array_length(_esperado, 1) LOOP
    -- Toda sobrecarga conta: uma versao nova sem trava seria um caminho aberto.
    SELECT count(*), string_agg(p.oid::regprocedure::text, ', ')
             FILTER (WHERE position(_esperado[_i][2] IN p.prosrc) = 0)
      INTO _total, _sem_trava
      FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.proname = _esperado[_i][1];

    IF _total = 0 THEN
      RAISE EXCEPTION 'FALHOU 19: funcao % sumiu -- a trava da A-014 foi junto', _esperado[_i][1];
    END IF;

    IF _sem_trava IS NOT NULL THEN
      RAISE EXCEPTION 'FALHOU 19b: % sem a trava "%" -- volta a aceitar chamada sem usuario',
        _sem_trava, _esperado[_i][2];
    END IF;
  END LOOP;

  -- Nenhuma funcao do schema public pode voltar ao padrao fail-open.
  SELECT string_agg(p.proname, ', ' ORDER BY p.proname) INTO _frouxas
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.prokind = 'f'
     AND p.prosrc ~ 'auth\.uid\(\) IS NOT NULL AND NOT';
  IF _frouxas IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 19c: checagem fail-open de volta em: % -- chamada sem usuario passa direto', _frouxas;
  END IF;

  RAISE NOTICE 'OK: 13 funcoes de plataforma com trava central e zero checagem fail-open';
END;
$$;

-- =============================================================================
-- 20) A-032: todo aviso gravado por rotina do banco leva a organizacao
-- -----------------------------------------------------------------------------
-- `public.notifications.organization_id` e NOT NULL e tem como padrao
-- `default_org_for_current_user()`, que depende de `auth.uid()`. INSERT sem essa
-- coluna funciona no teste manual (com usuario logado) e quebra no cron, onde
-- nao ha usuario: o lote inteiro aborta e o aviso nunca chega a ninguem.
-- =============================================================================
DO $$
DECLARE
  _sem_coluna text;
  _sem_lista  text;
BEGIN
  SELECT string_agg(DISTINCT p.proname, ', ') INTO _sem_coluna
    FROM pg_proc p,
         LATERAL regexp_matches(
           p.prosrc, 'INSERT\s+INTO\s+public\.notifications\s*\(([^)]*)\)', 'gi'
         ) AS m(colunas)
   WHERE p.pronamespace = 'public'::regnamespace
     AND m.colunas[1] !~* 'organization_id';
  IF _sem_coluna IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 20: % grava aviso sem organization_id -- quebra no cron e ninguem e avisado', _sem_coluna;
  END IF;

  -- INSERT sem lista de colunas depende da ordem fisica da tabela: mesmo risco.
  SELECT string_agg(p.proname, ', ' ORDER BY p.proname) INTO _sem_lista
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.prosrc ~* 'INSERT\s+INTO\s+public\.notifications\s+(VALUES|SELECT)';
  IF _sem_lista IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 20b: % grava aviso sem listar as colunas -- organization_id fica a merce da ordem da tabela', _sem_lista;
  END IF;

  RAISE NOTICE 'OK: toda rotina que grava aviso informa a organizacao do destinatario';
END;
$$;

-- =============================================================================
-- 21) A-031: o upsert da lista de destinatarios continua inferivel
-- -----------------------------------------------------------------------------
-- `campaign-enqueue-recipients` grava com
-- `onConflict: 'campaign_id,stakeholder_id'`. O Postgres so infere um indice
-- PARCIAL se receber o mesmo predicado — coisa que o supabase-js nao envia —,
-- entao com indice parcial toda montagem morre com 42P10 e a campanha fica sem
-- destinatarios. O indice tem de seguir total.
-- =============================================================================
DO $$
DECLARE
  _total integer;
  _parcial integer;
BEGIN
  SELECT count(*) FILTER (WHERE i.indpred IS NULL),
         count(*) FILTER (WHERE i.indpred IS NOT NULL)
    INTO _total, _parcial
    FROM pg_index i
    JOIN pg_class c ON c.oid = i.indrelid
   WHERE c.relnamespace = 'public'::regnamespace
     AND c.relname = 'campaign_recipients'
     AND i.indisunique
     AND (
       SELECT array_agg(a.attname::text ORDER BY k.ord)
         FROM unnest(i.indkey) WITH ORDINALITY AS k(attnum, ord)
         JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.attnum
     ) = ARRAY['campaign_id', 'stakeholder_id'];

  IF _total = 0 THEN
    RAISE EXCEPTION 'FALHOU 21: sem indice unico TOTAL (campaign_id, stakeholder_id) -- a montagem da lista volta a falhar com 42P10 (parciais encontrados: %)', _parcial;
  END IF;

  RAISE NOTICE 'OK: lista de destinatarios com indice unico inferivel pelo upsert';
END;
$$;

-- =============================================================================
-- 22) A-061: o banco aceita os rotulos de consumo que o codigo grava
-- -----------------------------------------------------------------------------
-- `lusha-reveal` grava `operation = 'reveal'` e `lusha-decision-makers` grava
-- 'decision_makers'. Rotulo fora do CHECK vira 23514 e o gasto some em silencio
-- (`logLushaCreditUsage` nao derruba a revelacao ja paga, de proposito).
-- Checagem de comportamento: grava e desfaz.
-- =============================================================================
DO $$
DECLARE
  _rotulos text[] := ARRAY['reveal', 'decision_makers', 'search_contacts'];
  _i integer;
BEGIN
  -- A tabela tem FK para `organizations` (20261202063100), entao a linha de teste
  -- precisa de uma empresa viva. Sem isso o insert morre com 23503 na FK e o guard
  -- acusa uma falha que nao existe. Mesmo padrao dos outros checks (check-chave-hubspot,
  -- check-dsar-erasure); a transacao termina em ROLLBACK, nada sobrevive.
  -- O trigger handle_new_organization cria o vinculo em organization_members
  -- com NEW.owner_id; a FK organization_members_user_id_fkey exige o usuario em
  -- auth.users. Sem o usuario, o insert da empresa morre com 23503 antes de
  -- chegar ao teste do CHECK. A transacao termina em ROLLBACK.
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES ('11111111-1111-1111-1111-111111111111', 'qa-auth-gates@exemplo.com',
          '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'QA Portoes', 'qa-auth-gates-check',
          '11111111-1111-1111-1111-111111111111')
  ON CONFLICT (id) DO NOTHING;

  FOR _i IN 1 .. array_length(_rotulos, 1) LOOP
    BEGIN
      INSERT INTO public.lusha_credit_usage_log
        (organization_id, user_id, endpoint, operation, success, credits_charged, records_returned)
      VALUES
        ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
         '11111111-1111-1111-1111-111111111111',
         '/guard/check-auth-gates', _rotulos[_i], true, 0, 0);
    EXCEPTION WHEN check_violation THEN
      RAISE EXCEPTION 'FALHOU 22: o banco recusa operation=% -- o gasto da Lusha deixa de ser registrado', _rotulos[_i];
    END;
  END LOOP;

  DELETE FROM public.lusha_credit_usage_log WHERE endpoint = '/guard/check-auth-gates';

  RAISE NOTICE 'OK: consumo da Lusha aceita os rotulos gravados pelas edge functions';
END;
$$;

-- =============================================================================
-- 23) A-030: diagnostico e limpeza de restos de empresa apagada
-- -----------------------------------------------------------------------------
-- As duas funcoes sao de plataforma: leitura do estado e limpeza sob
-- confirmacao. A limpeza NAO pode apagar `audit_logs` — a trilha fica, so o
-- ponteiro quebrado vira NULL. Sem este bloco, uma reescrita descuidada apagaria
-- auditoria em producao sem ninguem notar.
-- =============================================================================
DO $$
DECLARE
  _leitura text;
  _limpeza text;
  _nao_validadas integer;
BEGIN
  SELECT p.prosrc INTO _leitura
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.proname = 'restos_de_empresa_apagada';
  IF _leitura IS NULL THEN
    RAISE EXCEPTION 'FALHOU 23: restos_de_empresa_apagada nao existe -- o dono perde a unica tela do problema';
  END IF;
  IF position('assert_service_or_platform_admin()' IN _leitura) = 0 THEN
    RAISE EXCEPTION 'FALHOU 23b: restos_de_empresa_apagada sem trava -- qualquer usuario leria a contagem de todas as empresas';
  END IF;

  SELECT p.prosrc INTO _limpeza
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.proname = 'limpar_restos_de_empresa_apagada';
  IF _limpeza IS NULL THEN
    RAISE EXCEPTION 'FALHOU 23c: limpar_restos_de_empresa_apagada nao existe';
  END IF;
  IF position('assert_service_or_platform_admin()' IN _limpeza) = 0 THEN
    RAISE EXCEPTION 'FALHOU 23d: limpar_restos_de_empresa_apagada sem trava -- qualquer usuario apagaria dado de todas as empresas';
  END IF;
  IF position('ponteiro_anulado' IN _limpeza) = 0
     OR _limpeza !~* 'audit_logs' THEN
    RAISE EXCEPTION 'FALHOU 23e: a limpeza perdeu o tratamento especial de audit_logs -- a trilha de auditoria seria apagada';
  END IF;
  IF _limpeza !~* 'IF NOT _confirmar THEN' THEN
    RAISE EXCEPTION 'FALHOU 23f: a limpeza perdeu a confirmacao -- apagaria dado sem o dono pedir';
  END IF;

  SELECT count(*) INTO _nao_validadas
    FROM pg_constraint c
   WHERE c.contype = 'f'
     AND c.confrelid = 'public.organizations'::regclass
     AND NOT c.convalidated;

  RAISE NOTICE 'OK: diagnostico e limpeza de restos no lugar (% chave(s) ainda sem checagem do passado)', _nao_validadas;
END;
$$;

-- ---------------------------------------------------------------------------
-- 40) E031 / A7: a carteira inteira muda de maos (inclusive campanhas, registro
--     privado e de quem ja saiu) e o dono da organizacao so' muda pela rotina
--     Fica fora da ordem numerica: no fim do arquivo conflita com as secoes
--     que outras branches acrescentam ali.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  _org uuid := gen_random_uuid();
  _dono uuid := gen_random_uuid();
  _admin uuid := gen_random_uuid();
  _sai uuid := gen_random_uuid();
  _fica uuid := gen_random_uuid();
  _empresa uuid;
  _campanha uuid;
  _r jsonb;
  _ator uuid;
BEGIN
  INSERT INTO auth.users (id, email) VALUES
    (_dono, 'e031-dono@exemplo.com'), (_admin, 'e031-admin@exemplo.com'),
    (_sai, 'e031-sai@exemplo.com'), (_fica, 'e031-fica@exemplo.com');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'E031', 'e031-' || _org, _dono);
  INSERT INTO public.organization_members (organization_id, user_id, role) VALUES
    (_org, _dono, 'admin'), (_org, _admin, 'admin'),
    (_org, _sai, 'sdr'), (_org, _fica, 'sdr')
  ON CONFLICT (organization_id, user_id) DO UPDATE SET role = EXCLUDED.role;

  INSERT INTO public.companies (name, organization_id, user_id, visibility)
  VALUES ('E031 privada', _org, _sai, 'private') RETURNING id INTO _empresa;
  INSERT INTO public.campaigns (name, organization_id, user_id, visibility)
  VALUES ('E031 campanha', _org, _sai, 'private') RETURNING id INTO _campanha;

  -- quem nao e admin nao conta nem transfere
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _fica, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _fica::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.contar_registros_do_membro(_org, _sai);
    RAISE EXCEPTION 'FALHOU 40a: sdr contou os registros de um colega';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.reatribuir_registros(_org, _sai, _fica);
    RAISE EXCEPTION 'FALHOU 40b: sdr transferiu a carteira de um colega';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  -- a pessoa saiu antes de alguem transferir
  DELETE FROM public.organization_members WHERE organization_id = _org AND user_id = _sai;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', _admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
  SET LOCAL ROLE authenticated;

  _r := public.contar_registros_do_membro(_org, _sai);
  IF (_r ->> 'empresas')::int <> 1 OR (_r ->> 'campanhas')::int <> 1 THEN
    RAISE EXCEPTION 'FALHOU 40c: contagem nao enxergou os registros privados: %', _r;
  END IF;

  _r := public.reatribuir_registros(_org, _sai, _fica);
  IF (_r ->> 'empresas')::int <> 1 OR (_r ->> 'campanhas')::int <> 1 THEN
    RAISE EXCEPTION 'FALHOU 40d: transferencia de ex-membro devolveu %', _r;
  END IF;

  BEGIN
    PERFORM public.reatribuir_registros(_org, gen_random_uuid(), _fica);
    RAISE EXCEPTION 'FALHOU 40e: aceitou origem sem vinculo e sem registro';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;

  -- fora da rotina o user_id continua travado, mesmo na mesma transacao
  BEGIN
    UPDATE public.companies SET user_id = _admin WHERE id = _empresa;
    IF FOUND THEN RAISE EXCEPTION 'FALHOU 40f: trocou o user_id da empresa fora da rotina'; END IF;
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Changing user_id is not allowed' THEN RAISE; END IF;
  END;
  RESET ROLE;
  BEGIN
    UPDATE public.campaigns SET user_id = _admin WHERE id = _campanha;
    RAISE EXCEPTION 'FALHOU 40g: trocou o user_id da campanha fora da rotina';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Changing user_id is not allowed' THEN RAISE; END IF;
  END;

  IF (SELECT user_id FROM public.companies WHERE id = _empresa) <> _fica
     OR (SELECT user_id FROM public.campaigns WHERE id = _campanha) <> _fica THEN
    RAISE EXCEPTION 'FALHOU 40h: empresa ou campanha nao ficou com o destino';
  END IF;

  -- dono: nem outro admin nem o proprio dono gravam direto
  FOREACH _ator IN ARRAY ARRAY[_admin, _dono] LOOP
    -- aal2: secoes anteriores deixam a exigencia de MFA ligada na transacao
    PERFORM set_config('request.jwt.claims', json_build_object('sub', _ator, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    PERFORM set_config('request.jwt.claim.sub', _ator::text, true);
    SET LOCAL ROLE authenticated;
    BEGIN
      UPDATE public.organizations SET owner_id = _admin WHERE id = _org AND owner_id <> _admin;
      IF FOUND THEN RAISE EXCEPTION 'FALHOU 40i: dono trocado fora da rotina'; END IF;
      IF _ator = _admin THEN RAISE EXCEPTION 'FALHOU 40i: a escrita do admin nem chegou a linha'; END IF;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    RESET ROLE;
  END LOOP;

  -- o resto da organizacao continua editavel, e a rotina continua trocando o dono
  SET LOCAL ROLE authenticated;
  UPDATE public.organizations SET name = 'E031 renomeada' WHERE id = _org;
  IF NOT FOUND THEN RAISE EXCEPTION 'FALHOU 40j: admin deixou de renomear a organizacao'; END IF;
  PERFORM public.transferir_propriedade(_org, _admin);
  RESET ROLE;
  IF (SELECT owner_id FROM public.organizations WHERE id = _org) <> _admin THEN
    RAISE EXCEPTION 'FALHOU 40k: transferir_propriedade nao trocou o dono';
  END IF;

  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  RAISE NOTICE 'OK: carteira transferida por inteiro e dono so pela rotina';
END;
$$;

-- =============================================================================
-- 24) A-045: toda funcao de `public` fixa o caminho de busca
-- -----------------------------------------------------------------------------
-- Sem `SET search_path`, quem chama decide onde o Postgres procura tabela e
-- funcao: um schema plantado na frente do `public` troca o que a funcao enxerga.
-- Em funcao SECURITY DEFINER isso vira escalada de privilegio.
-- =============================================================================
DO $$
DECLARE
  _soltas text;
BEGIN
  SELECT string_agg(p.proname || CASE WHEN p.prosecdef THEN ' (SECURITY DEFINER)' ELSE '' END, ', '
                    ORDER BY p.proname)
    INTO _soltas
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.prokind = 'f'
     AND NOT EXISTS (
       SELECT 1 FROM unnest(coalesce(p.proconfig, ARRAY[]::text[])) c
        WHERE c LIKE 'search_path=%'
     );
  IF _soltas IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 24: funcao sem search_path fixo: % -- quem chama escolhe onde o Postgres procura', _soltas;
  END IF;

  RAISE NOTICE 'OK: toda funcao de public fixa o search_path';
END;
$$;

-- =============================================================================
-- 25) A-118: meta de vendas nasce com autor, senao nenhuma meta e criada
-- -----------------------------------------------------------------------------
-- `sales_goals.user_id` e NOT NULL e a tela nao manda esse campo (o hook
-- `useSalesGoals.ts` so envia dono, periodo, metrica e alvo). Sem DEFAULT, todo
-- "Criar meta" morria com 23502 -- medido em 2026-12-17, e por isso a producao
-- tinha negocios e nenhuma meta. O default tem de ser auth.uid(), nao um valor
-- fixo: o autor e quem esta logado.
-- =============================================================================
DO $$
DECLARE
  _default text;
  _criada uuid;
BEGIN
  SELECT pg_get_expr(d.adbin, d.adrelid)
    INTO _default
    FROM pg_attribute a
    LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
   WHERE a.attrelid = 'public.sales_goals'::regclass
     AND a.attname = 'user_id';

  IF _default IS NULL THEN
    RAISE EXCEPTION 'FALHOU 25a: sales_goals.user_id perdeu o DEFAULT -- criar meta volta a falhar com 23502';
  END IF;
  IF _default !~* 'auth\.uid\(\)' THEN
    RAISE EXCEPTION 'FALHOU 25b: sales_goals.user_id nasce de "%" em vez de auth.uid() -- autor da meta sai errado', _default;
  END IF;

  -- O insert da tela, sem user_id, tem de passar.
  PERFORM set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
  PERFORM set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);

  BEGIN
    INSERT INTO public.sales_goals (organization_id, owner_id, period, period_start, metric, target)
    SELECT id, NULL, 'month', date_trunc('month', now())::date, 'won_value', 1
      FROM public.organizations
     LIMIT 1
    RETURNING user_id INTO _criada;
  EXCEPTION WHEN not_null_violation THEN
    RAISE EXCEPTION 'FALHOU 25c: criar meta sem user_id ainda estoura NOT NULL -- e o bug A-118 de volta';
  END;

  IF _criada IS DISTINCT FROM '11111111-1111-1111-1111-111111111111'::uuid THEN
    RAISE EXCEPTION 'FALHOU 25d: a meta nasceu com autor "%" em vez do usuario logado', _criada;
  END IF;

  RAISE NOTICE 'OK: meta de vendas nasce com o autor logado';
END;
$$;

-- ---------------------------------------------------------------------------
-- 26. AU13: registro de tentativas de login
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  _org uuid := gen_random_uuid();
  _outra uuid := gen_random_uuid();
  _ana uuid := gen_random_uuid();
  _bia uuid := gen_random_uuid();
  _s1 uuid := gen_random_uuid();
  _s2 uuid := gen_random_uuid();
  _n integer;
  _txt text;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (_ana, 'Ana-AU13@exemplo.com'), (_bia, 'bia-au13@exemplo.com');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'AU13', 'au13-' || _org, _ana), (_outra, 'AU13 b', 'au13-' || _outra, _bia);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _ana, 'admin'), (_outra, _bia, 'admin') ON CONFLICT DO NOTHING;
  DELETE FROM public.user_roles WHERE user_id IN (_ana, _bia);

  -- robo e dona da conta ao mesmo tempo: o sucesso e de quem tem o IP da sessao
  PERFORM public.registrar_tentativa_login('ana-au13@exemplo.com', '203.0.113.7', 'Chrome');
  PERFORM public.registrar_tentativa_login('ana-au13@exemplo.com', '198.51.100.66', 'robo');
  PERFORM public.registrar_tentativa_login('ninguem-au13@exemplo.com', '198.51.100.66', 'robo');
  INSERT INTO auth.sessions (id, user_id, created_at, updated_at, ip, user_agent)
  VALUES (_s1, _ana, now(), now(), '203.0.113.7', 'Chrome');
  INSERT INTO auth.mfa_amr_claims (id, session_id, created_at, updated_at, authentication_method)
  VALUES (gen_random_uuid(), _s1, now(), now(), 'password');
  PERFORM public.conciliar_tentativas_login();

  SELECT string_agg(ip || '=' || resultado, ' ' ORDER BY ip) INTO _txt
    FROM public.login_attempts WHERE email = 'ana-au13@exemplo.com';
  IF _txt IS DISTINCT FROM '198.51.100.66=pendente 203.0.113.7=sucesso' THEN
    RAISE EXCEPTION 'FALHOU 26a: sucesso casado com a tentativa errada: %', _txt;
  END IF;

  -- passados 3 minutos sem sessao, e falha; e rodar de novo nao duplica o sucesso
  UPDATE public.login_attempts SET created_at = now() - interval '4 minutes'
   WHERE resultado = 'pendente';
  PERFORM public.conciliar_tentativas_login();
  PERFORM public.conciliar_tentativas_login();
  SELECT count(*) FILTER (WHERE resultado = 'falha') * 10 + count(*) FILTER (WHERE resultado = 'sucesso')
    INTO _n FROM public.login_attempts WHERE email LIKE '%-au13@exemplo.com';
  IF _n IS DISTINCT FROM 21 THEN
    RAISE EXCEPTION 'FALHOU 26b: esperado 2 falhas e 1 sucesso, veio %', _n;
  END IF;

  -- login por Google nao passa pela edge: tem que aparecer pela sessao
  INSERT INTO auth.sessions (id, user_id, created_at, updated_at, ip, user_agent)
  VALUES (_s2, _bia, now(), now(), '192.0.2.5', 'Safari');
  INSERT INTO auth.mfa_amr_claims (id, session_id, created_at, updated_at, authentication_method)
  VALUES (gen_random_uuid(), _s2, now(), now(), 'oauth');
  PERFORM public.conciliar_tentativas_login();
  IF NOT EXISTS (SELECT 1 FROM public.login_attempts
                  WHERE session_id = _s2 AND metodo = 'oauth' AND resultado = 'sucesso' AND ip = '192.0.2.5') THEN
    RAISE EXCEPTION 'FALHOU 26c: login sem tentativa previa nao foi registrado';
  END IF;

  -- entrou e saiu antes da rotina passar: sem sessao, vale o last_sign_in_at
  DELETE FROM public.login_attempts WHERE user_id = _ana;
  DELETE FROM auth.sessions WHERE id = _s1;
  PERFORM public.registrar_tentativa_login('ana-au13@exemplo.com', '203.0.113.7', 'Chrome');
  UPDATE auth.users SET last_sign_in_at = now() WHERE id = _ana;
  PERFORM public.conciliar_tentativas_login();
  IF NOT EXISTS (SELECT 1 FROM public.login_attempts WHERE user_id = _ana AND resultado = 'sucesso') THEN
    RAISE EXCEPTION 'FALHOU 26d: login seguido de logout rapido virou falha';
  END IF;

  -- robo insistindo durante o bloqueio soma na mesma linha
  FOR _n IN 1..5 LOOP
    PERFORM public.registrar_tentativa_login('ana-au13@exemplo.com', '198.51.100.66', 'robo', true);
  END LOOP;
  FOR _n IN 1..5 LOOP
    PERFORM public.registrar_tentativa_login('x' || _n || '-au13@exemplo.com', '198.51.100.99', 'robo', true, true);
  END LOOP;
  SELECT string_agg(repeticoes::text, ',') INTO _txt FROM public.login_attempts WHERE resultado = 'bloqueado';
  IF _txt IS DISTINCT FROM '5,5' THEN
    RAISE EXCEPTION 'FALHOU 26e: bloqueio repetido deveria somar em 2 linhas de 5, veio %', _txt;
  END IF;

  -- leitura: admin ve so a propria organizacao, e nao ve e-mail sem conta
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _ana, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _ana::text, true);
  SELECT string_agg(DISTINCT r.email, ',') INTO _txt FROM public.read_login_attempts(_org) r;
  IF _txt IS DISTINCT FROM 'ana-au13@exemplo.com' THEN
    RAISE EXCEPTION 'FALHOU 26f: admin comum viu tentativas de fora da organizacao: %', _txt;
  END IF;
  BEGIN
    PERFORM * FROM public.read_login_attempts(_outra);
    RAISE EXCEPTION 'FALHOU 26g: leu tentativas de outra organizacao';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  -- admin da plataforma tambem ve e-mail sem conta
  INSERT INTO public.user_roles (user_id, role) VALUES (_ana, 'admin');
  IF NOT EXISTS (SELECT 1 FROM public.read_login_attempts(_org) r
                  WHERE r.email = 'ninguem-au13@exemplo.com' AND NOT r.conta_existe AND r.resultado = 'falha') THEN
    RAISE EXCEPTION 'FALHOU 26h: admin da plataforma nao ve tentativa em conta inexistente';
  END IF;
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  IF has_function_privilege('anon', 'public.registrar_tentativa_login(text,text,text,boolean,boolean)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.registrar_tentativa_login(text,text,text,boolean,boolean)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.conciliar_tentativas_login()', 'EXECUTE')
     -- A assinatura mudou na E193 (ganhou `_deslocamento` com DEFAULT): o
     -- overload de 4 argumentos deixou de existir. Resolver pelo catalogo
     -- mede a funcao que esta la, em vez de quebrar a check quando muda.
     OR EXISTS (
          SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE n.nspname = 'public' AND p.proname = 'read_login_attempts'
             AND has_function_privilege('anon', p.oid, 'EXECUTE'))
     OR has_table_privilege('anon', 'public.login_attempts', 'SELECT')
     OR has_table_privilege('authenticated', 'public.login_attempts', 'SELECT') THEN
    RAISE EXCEPTION 'FALHOU 26i: visitante ou usuario comum alcanca o registro de login direto';
  END IF;

  RAISE NOTICE 'OK: tentativas de login registradas, conciliadas e isoladas por organizacao';
END;
$$;

-- =============================================================================
-- 31) E010 / A-014: rotina de plataforma nao aceita admin de organizacao
-- -----------------------------------------------------------------------------
-- `assert_service_or_admin()` aceita 'admin' de qualquer empresa; ficou so no
-- reprocessamento e na LGPD, onde o escopo ja e por organizacao. Checagem de
-- codigo pelo mesmo motivo do bloco 18 (o guard roda como `postgres`).
-- =============================================================================
DO $$
DECLARE
  _nome text;
  _total integer;
  _sem_trava text;
  _frouxas text;
BEGIN
  FOREACH _nome IN ARRAY ARRAY[
    'cron_http_resumo', 'evaluate_partition_policies', 'pg_catalog_rls_tables',
    'pg_columns_for_insert', 'pg_net_health'
  ] LOOP
    SELECT count(*), string_agg(p.oid::regprocedure::text, ', ')
             FILTER (WHERE p.prosrc !~* 'PERFORM\s+public\.assert_service_or_platform_admin\(\)')
      INTO _total, _sem_trava
      FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.proname = _nome;

    IF _total = 0 THEN
      RAISE EXCEPTION 'FALHOU 31: funcao % sumiu -- a trava da E010 foi junto', _nome;
    END IF;

    IF _sem_trava IS NOT NULL THEN
      RAISE EXCEPTION 'FALHOU 31b: % sem a trava de admin da plataforma', _sem_trava;
    END IF;
  END LOOP;

  SELECT string_agg(p.proname, ', ' ORDER BY p.proname) INTO _frouxas
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND p.prosrc ~* 'PERFORM\s+(public\.)?assert_service_or_admin\s*\('
     AND p.proname NOT IN (
       'replay_dead_letter_batch', 'replay_instagram_dead_letter_batch',
       'replay_web_dead_letter_batch', 'erase_subject_data',
       'process_due_account_deletions');
  IF _frouxas IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 31c: trava que aceita admin de organizacao fora de reprocessamento/LGPD: %', _frouxas;
  END IF;

  RAISE NOTICE 'OK: rotinas de plataforma exigem admin da plataforma';
END;
$$;

-- 37) E037 / A-033: job de cron com hora fixa tem intervalo cadastrado. Sem a
-- linha, verificar_crons_parados() nao avalia o job e a parada passa em branco.
DO $$
DECLARE
  _faltam text;
BEGIN
  SELECT string_agg(j.jobname || ' (' || j.schedule || ')', ', ' ORDER BY j.jobname)
    INTO _faltam
    FROM cron.job j
    LEFT JOIN public.cron_job_esperado e USING (jobname)
   WHERE split_part(j.schedule, ' ', 2) <> '*'
     AND j.schedule NOT LIKE '%second%'
     AND e.jobname IS NULL;
  IF _faltam IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 37: job de hora fixa sem linha em cron_job_esperado: %', _faltam;
  END IF;
  RAISE NOTICE 'OK: todo job de hora fixa tem intervalo cadastrado';
END;
$$;

-- ---------------------------------------------------------------------
-- 32. A-141: rotina agendada so chega a edge function por chamar_edge
-- ---------------------------------------------------------------------
DO $$
BEGIN
  IF has_function_privilege('anon', 'public.chamar_edge(text,jsonb,jsonb,integer,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.chamar_edge(text,jsonb,jsonb,integer,text)', 'EXECUTE')
     OR has_function_privilege('service_role', 'public.chamar_edge(text,jsonb,jsonb,integer,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 32a: papel da API executa chamar_edge, que manda a chave de servico';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'SUPABASE_URL')
     AND public.chamar_edge('health', '{}') IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 32b: chamar_edge chamou sem o endereco no Vault';
  END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE command ~* '\.supabase\.co/functions/v1/') THEN
    RAISE EXCEPTION 'FALHOU 32c: rotina com endereco de projeto escrito no comando';
  END IF;

  RAISE NOTICE 'OK: rotinas sem endereco fixo e chamar_edge fora do alcance da API';
END;
$$;

-- 35) E035 (A-034, A-036): a publicacao do Realtime e' exatamente o que a tela assina
--
-- Tabela assinada fora da publicacao nao da erro: a tela so' para de se atualizar.
-- Tabela a mais publicada entrega linha que ninguem pediu. A lista abaixo e'
-- conferida contra o codigo do front por `realtimePublicacao.test.ts`.
DO $$
DECLARE
  _esperadas text[] := ARRAY[
    'automation_execution_logs','automation_steps','companies','deals',
    'lusha_dm_search_history','notifications','scrape_dead_letter','scrape_jobs',
    'scrape_queue','scrape_results','workflows'];
  _full text[] := ARRAY[
    'automation_execution_logs','companies','scrape_dead_letter','scrape_jobs','scrape_queue'];
  _txt text;
BEGIN
  SELECT string_agg(format('%s.%s', schemaname, tablename), ',' ORDER BY schemaname, tablename COLLATE "C")
    INTO _txt FROM pg_publication_tables WHERE pubname = 'supabase_realtime';
  IF _txt IS DISTINCT FROM 'public.' || array_to_string(_esperadas, ',public.') THEN
    RAISE EXCEPTION 'FALHOU 35a: publicacao supabase_realtime diferente do esperado: %', _txt;
  END IF;

  SELECT string_agg(c.relname, ',' ORDER BY c.relname COLLATE "C") INTO _txt
    FROM pg_class c
   WHERE c.relnamespace = 'public'::regnamespace
     AND c.relname = ANY (_esperadas) AND c.relreplident = 'f';
  IF _txt IS DISTINCT FROM array_to_string(_full, ',') THEN
    RAISE EXCEPTION 'FALHOU 35b: REPLICA IDENTITY FULL diferente do esperado: %', _txt;
  END IF;

  -- o Realtime so' filtra por usuario quando a tabela tem RLS e regra de leitura
  SELECT string_agg(t, ',') INTO _txt
    FROM unnest(_esperadas) t
   WHERE NOT (SELECT relrowsecurity FROM pg_class WHERE oid = ('public.' || t)::regclass)
      OR NOT EXISTS (SELECT 1 FROM pg_policies p
                      WHERE p.schemaname = 'public' AND p.tablename = t AND p.cmd IN ('SELECT','ALL')
                        AND p.roles && ARRAY['authenticated','public']::name[])
      OR EXISTS (SELECT 1 FROM pg_policies p
                  WHERE p.schemaname = 'public' AND p.tablename = t AND p.cmd IN ('SELECT','ALL')
                    AND p.roles && ARRAY['authenticated','public']::name[] AND p.qual = 'true');
  IF _txt IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 35c: tabela publicada sem RLS de leitura restrita: %', _txt;
  END IF;

  RAISE NOTICE 'OK: Realtime publica so o que a tela assina, com RLS de leitura';
END;
$$;

-- ---------------------------------------------------------------------------
-- 36) E036 / A-036: busca de contatos (Lusha) e de quem buscou ou do admin
-- ---------------------------------------------------------------------------
-- UPDATE e DELETE sem WHERE de proposito: com WHERE o Postgres aplica tambem a
-- policy de SELECT, que esconderia uma policy de escrita aberta.
DO $$
DECLARE
  _org uuid := gen_random_uuid();
  _dono uuid := gen_random_uuid();
  _autor uuid := gen_random_uuid();
  _colega uuid := gen_random_uuid();
  _sessao uuid := gen_random_uuid();
  _n integer;
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (_dono, 'dono-a036@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
         (_autor, 'autor-a036@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
         (_colega, 'colega-a036@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard A-036', 'guard-a036-' || substr(_org::text, 1, 8), _dono);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _autor, 'sdr'), (_org, _colega, 'manager');
  -- a organizacao do teste tem de ser a padrao do colega (regra antiga)
  UPDATE public.organization_members SET created_at = now() - interval '1 year'
   WHERE organization_id = _org;
  INSERT INTO public.lusha_search_sessions (id, user_id, organization_id, company_name)
  VALUES (_sessao, _autor, _org, 'Guard A-036');

  PERFORM set_config('request.jwt.claim.sub', _colega::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _colega::text, 'role', 'authenticated')::text, true);
  IF public.default_org_for_current_user() IS DISTINCT FROM _org THEN
    RAISE EXCEPTION 'FALHOU 36: preparo invalido, a organizacao padrao do colega nao e a do teste';
  END IF;
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO _n FROM public.lusha_search_sessions WHERE id = _sessao;
  IF _n <> 0 THEN
    RAISE EXCEPTION 'FALHOU 36a: colega sem papel de admin le a busca de outra pessoa (lss_select)';
  END IF;
  UPDATE public.lusha_search_sessions SET error_message = 'colega';
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n <> 0 THEN
    RAISE EXCEPTION 'FALHOU 36b: colega altera a busca de outra pessoa (lss_update)';
  END IF;
  DELETE FROM public.lusha_search_sessions;
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n <> 0 THEN
    RAISE EXCEPTION 'FALHOU 36c: colega apaga a busca de outra pessoa (lss_delete)';
  END IF;
  RESET ROLE;

  PERFORM set_config('request.jwt.claim.sub', _autor::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _autor::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.lusha_search_sessions SET error_message = 'autor' WHERE id = _sessao;
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 36d: quem fez a busca nao consegue mais ler e alterar a propria';
  END IF;
  RESET ROLE;

  PERFORM set_config('request.jwt.claim.sub', _dono::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _dono::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.lusha_search_sessions SET error_message = 'admin' WHERE id = _sessao;
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 36e: admin da organizacao nao consegue ler e alterar a busca da equipe';
  END IF;
  DELETE FROM public.lusha_search_sessions WHERE id = _sessao;
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 36f: admin da organizacao nao consegue apagar a busca da equipe';
  END IF;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  RAISE NOTICE 'OK: busca de contatos so para quem buscou e para o admin';
END;
$$;

-- ---------------------------------------------------------------------
-- 44) E144 / A-040: toda chave estrangeira de `public` tem indice. Sem ele,
--     apagar ou trocar a chave na tabela pai varre a tabela filha inteira.
--     Mesma regra do lint fk_without_index do retrato do banco: as primeiras
--     colunas de algum indice (valido) sao as colunas da chave, na ordem.
-- ---------------------------------------------------------------------
DO $$
DECLARE
  _faltando text;
BEGIN
  SELECT string_agg(format('%s (%s)', con.conrelid::regclass, con.conname), ', ' ORDER BY con.conname)
    INTO _faltando
    FROM pg_constraint con
    JOIN pg_namespace n ON n.oid = con.connamespace
   WHERE con.contype = 'f'
     AND n.nspname = 'public'
     AND NOT EXISTS (
       SELECT 1 FROM pg_index ix
        WHERE ix.indrelid = con.conrelid
          AND ix.indisvalid
          AND (ix.indkey::int2[])[0:array_length(con.conkey, 1) - 1] = con.conkey::int2[]
     );

  IF _faltando IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 44: chave estrangeira sem indice: %. Crie o indice na mesma migration.', _faltando;
  END IF;

  RAISE NOTICE 'OK: toda chave estrangeira de public tem indice';
END;
$$;

-- =============================================================================
-- 49) E149 / A-057: trafego de teste fora do consumo mostrado e da cota
-- =============================================================================
DO $$
DECLARE
  _dono uuid := '0e149000-0000-4000-8000-000000000001';
  _org uuid;
  _teste uuid;
  _cliente uuid;
  _n bigint;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (_dono, 'dono-e149@exemplo.com');
  INSERT INTO public.organizations (name, slug, owner_id)
    VALUES ('Org E149', 'org-e149', _dono) RETURNING id INTO _org;
  -- o gatilho da organizacao ja cadastra o dono como membro
  INSERT INTO public.api_keys (user_id, organization_id, name, prefix, key_hash, interna)
    VALUES (_dono, _org, 'smoke', 'lx_t', 'hash-teste-e149', true) RETURNING id INTO _teste;
  INSERT INTO public.api_keys (user_id, organization_id, name, prefix, key_hash)
    VALUES (_dono, _org, 'cliente', 'lx_c', 'hash-cliente-e149') RETURNING id INTO _cliente;

  -- cota: so a chave de cliente soma na organizacao
  PERFORM public.authenticate_api_key('hash-teste-e149', 600);
  PERFORM public.authenticate_api_key('hash-teste-e149', 600);
  PERFORM public.authenticate_api_key('hash-cliente-e149', 600);
  SELECT coalesce(sum(count), 0) INTO _n FROM public.api_org_rate_limits WHERE organization_id = _org;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 49a: cota da organizacao contou % (esperado 1)', _n;
  END IF;
  -- a chave interna continua com teto proprio
  IF (SELECT allowed FROM public.authenticate_api_key('hash-teste-e149', 2)) THEN
    RAISE EXCEPTION 'FALHOU 49b: chave interna ficou sem teto';
  END IF;

  -- log recebe a marca da chave, mesmo sem a edge function informar
  INSERT INTO public.api_request_logs (api_key_id, organization_id, method, path, status_code, duration_ms)
  VALUES (_teste, _org, 'GET', '/public-api/me', 200, 10),
         (_teste, _org, 'GET', '/public-api/me', 200, 10),
         (_cliente, _org, 'GET', '/public-api/me', 200, 10);

  -- aal2: uma secao anterior pode deixar o segundo fator obrigatorio para admin
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _dono, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _dono::text, true);

  SELECT coalesce(sum(requests), 0) INTO _n FROM public.api_latency_stats(1, 20);
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 49c: stats padrao contou % (esperado so o cliente)', _n;
  END IF;
  SELECT coalesce(sum(requests), 0) INTO _n FROM public.api_latency_stats(1, 20, true);
  IF _n <> 3 THEN
    RAISE EXCEPTION 'FALHOU 49d: stats com internos contou % (esperado 3)', _n;
  END IF;
  SELECT coalesce(sum(requests), 0) INTO _n FROM public.api_latency_trend(1, 60);
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU 49e: trend padrao contou % (esperado so o cliente)', _n;
  END IF;
  SELECT coalesce(sum(requests), 0) INTO _n FROM public.api_latency_trend(1, 60, true);
  IF _n <> 3 THEN
    RAISE EXCEPTION 'FALHOU 49f: trend com internos contou % (esperado 3)', _n;
  END IF;

  -- o cliente nao marca a propria chave nem troca o segredo da interna
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    UPDATE public.api_keys SET interna = true WHERE id = _cliente;
    RAISE EXCEPTION 'FALHOU 49g: usuario comum marcou chave como interna';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.api_keys (user_id, organization_id, name, prefix, key_hash, interna)
      VALUES (_dono, _org, 'x', 'lx_x', 'hash-x-e149', true);
    RAISE EXCEPTION 'FALHOU 49h: usuario comum criou chave interna';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.api_keys SET key_hash = 'outro-e149' WHERE id = _teste;
    IF FOUND THEN
      RAISE EXCEPTION 'FALHOU 49i: usuario comum trocou o segredo da chave interna';
    END IF;
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  EXECUTE 'RESET ROLE';

  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  RAISE NOTICE 'OK: trafego de teste fora do consumo mostrado e da cota';
END;
$$;

-- ---------------------------------------------------------------------------
-- 32. A-068: webhook dispara para mudanca de qualquer membro da organizacao
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  _org   uuid := gen_random_uuid();
  _outra uuid := gen_random_uuid();
  _ana   uuid := gen_random_uuid();  -- cadastrou o webhook
  _bia   uuid := gen_random_uuid();  -- colega
  _caio  uuid := gen_random_uuid();  -- outra organizacao
  _wh    uuid := gen_random_uuid();
  _wh_caio uuid := gen_random_uuid();
  _emp   uuid := gen_random_uuid();
  _txt   text;
BEGIN
  INSERT INTO auth.users (id, email)
  VALUES (_ana, 'ana-a068@exemplo.com'), (_bia, 'bia-a068@exemplo.com'), (_caio, 'caio-a068@exemplo.com');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'A068', 'a068-' || _org, _ana), (_outra, 'A068 b', 'a068-' || _outra, _caio);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _ana, 'admin'), (_org, _bia, 'sdr'), (_outra, _caio, 'admin') ON CONFLICT DO NOTHING;

  INSERT INTO public.webhooks (id, organization_id, user_id, name, url, events, active, deleted_at)
  VALUES
    (_wh, _org, _ana, 'a068', 'https://exemplo.com/a',
     ARRAY['companies.insert', 'companies.update', 'companies.delete'], true, NULL),
    (_wh_caio, _outra, _caio, 'a068 b', 'https://exemplo.com/b', ARRAY['companies.insert'], true, NULL),
    (gen_random_uuid(), _org, _ana, 'a068 desligado', 'https://exemplo.com/c', ARRAY['companies.insert'], false, NULL),
    (gen_random_uuid(), _org, _ana, 'a068 lixeira', 'https://exemplo.com/d', ARRAY['companies.insert'], true, now()),
    (gen_random_uuid(), _org, _ana, 'a068 outro evento', 'https://exemplo.com/e', ARRAY['deals.insert'], true, NULL);

  INSERT INTO public.companies (id, organization_id, user_id, name) VALUES (_emp, _org, _bia, 'Empresa da colega');
  UPDATE public.companies SET name = 'Empresa da colega 2' WHERE id = _emp;
  DELETE FROM public.companies WHERE id = _emp;

  SELECT string_agg(d.event, ' ' ORDER BY d.event) INTO _txt
    FROM public.webhook_deliveries d
   WHERE d.webhook_id = _wh AND d.user_id = _ana AND d.organization_id = _org
     AND d.payload -> 'data' ->> 'user_id' = _bia::text;
  IF _txt IS DISTINCT FROM 'companies.delete companies.insert companies.update' THEN
    RAISE EXCEPTION 'FALHOU 32a: mudanca da colega nao chegou ao webhook da organizacao em nome do dono: %', _txt;
  END IF;
  IF EXISTS (SELECT 1 FROM public.webhook_deliveries d
              WHERE d.organization_id = _org AND d.webhook_id <> _wh) THEN
    RAISE EXCEPTION 'FALHOU 32b: webhook desligado, na lixeira ou sem o evento recebeu entrega';
  END IF;
  IF EXISTS (SELECT 1 FROM public.webhook_deliveries d WHERE d.organization_id = _outra) THEN
    RAISE EXCEPTION 'FALHOU 32c: outra organizacao recebeu evento alheio';
  END IF;
  SELECT string_agg(DISTINCT k, ' ' ORDER BY k) INTO _txt
    FROM public.webhook_deliveries d, jsonb_object_keys(d.payload) k WHERE d.webhook_id = _wh;
  IF _txt IS DISTINCT FROM 'data event timestamp' THEN
    RAISE EXCEPTION 'FALHOU 32d: formato do payload mudou: %', _txt;
  END IF;

  INSERT INTO public.companies (organization_id, user_id, name) VALUES (_outra, _caio, 'Empresa de fora');
  IF EXISTS (SELECT 1 FROM public.webhook_deliveries d
              WHERE d.webhook_id = _wh AND d.payload -> 'data' ->> 'organization_id' = _outra::text)
     OR (SELECT count(*) FROM public.webhook_deliveries d WHERE d.webhook_id = _wh_caio) <> 1 THEN
    RAISE EXCEPTION 'FALHOU 32e: evento de uma organizacao nao ficou so nela';
  END IF;

  PERFORM set_config('lux.exclusao_de_workspace', 'on', true);
  INSERT INTO public.companies (organization_id, user_id, name) VALUES (_org, _bia, 'Durante a exclusao');
  PERFORM set_config('lux.exclusao_de_workspace', '', true);
  IF (SELECT count(*) FROM public.webhook_deliveries d WHERE d.organization_id = _org) <> 3 THEN
    RAISE EXCEPTION 'FALHOU 32f: exclusao de workspace voltou a disparar webhook';
  END IF;

  -- 32g: o corpo sai na versao de contrato do cadastro (PR #793). Onde a coluna
  -- e webhook_envelope ainda nao existem, entram dubles (o ROLLBACK desfaz).
  ALTER TABLE public.webhooks ADD COLUMN IF NOT EXISTS contract_version text NOT NULL DEFAULT 'v1';
  IF to_regprocedure('public.webhook_envelope(text,uuid,text,jsonb,uuid,timestamptz)') IS NULL THEN
    CREATE FUNCTION public.webhook_envelope(text, uuid, text, jsonb, uuid, timestamptz)
    RETURNS jsonb LANGUAGE sql AS $f$
      SELECT CASE WHEN $1 = 'v2' THEN jsonb_build_object('contract_version', $1, 'id', $2, 'data', $4)
                  ELSE jsonb_build_object('event', $3, 'data', $4, 'timestamp', $6) END
    $f$;
  END IF;
  _wh := gen_random_uuid();
  INSERT INTO public.webhooks (id, organization_id, user_id, name, url, events, contract_version)
  VALUES (_wh, _org, _ana, 'a068 v2', 'https://exemplo.com/f', ARRAY['companies.insert'], 'v2');
  INSERT INTO public.companies (organization_id, user_id, name) VALUES (_org, _bia, 'Empresa em v2');
  IF NOT EXISTS (SELECT 1 FROM public.webhook_deliveries d
                  WHERE d.webhook_id = _wh AND d.payload ->> 'contract_version' = 'v2'
                    AND d.payload ->> 'id' = d.id::text) THEN
    RAISE EXCEPTION 'FALHOU 32g: webhook v2 nao recebeu o corpo v2';
  END IF;
  IF EXISTS (SELECT 1 FROM public.webhook_deliveries d
              WHERE d.organization_id = _org AND d.webhook_id <> _wh AND d.payload ? 'contract_version') THEN
    RAISE EXCEPTION 'FALHOU 32h: webhook v1 recebeu corpo v2';
  END IF;

  RAISE NOTICE 'OK: webhook recebe mudanca de qualquer membro e so da propria organizacao';
END;
$$;


-- =============================================================================
-- 27) A-020: a restricao por IP compara enderecos, nao texto
-- -----------------------------------------------------------------------------
-- IPv6 era comparado pelo comeco do texto: uma regra de um unico endereco
-- liberava outros, e um bloco deixava de fora enderecos que sao dele.
-- =============================================================================
DO $$
DECLARE
  _errados text;
BEGIN
  SELECT string_agg(format('%s em %s', c.ip, c.cidr), '; ') INTO _errados
    FROM (VALUES
      ('2001:db8::1234',   '2001:db8::1/128',      false),
      ('2001:db80::1',     '2001:db8::/32',        false),
      ('2001:db8:ffff::1', '2001:db8::/32',        true),
      ('2001:DB8::1',      '2001:0db8:0000::0001', true),
      ('2001:db8::1',      '2001:db8::/200',       false),
      ('2001:db8::1',      '1::2::3/64',           false),
      ('192.168.1.10',     '192.168.1.5/24',       true),
      ('192.168.2.1',      '192.168.1.0/24',       false),
      ('10.0.0.1',         '10.0.0.1',             true),
      ('10.0.0.2',         '10.0.0.1',             false),
      ('10.0.0.1',         '10.0.0.0/33',          false),
      ('10.0.0.0/8',       '10.0.0.0/8',           false),
      ('nao-e-ip',         '10.0.0.0/8',           false)
    ) AS c(ip, cidr, esperado)
   WHERE public.ip_in_cidr(c.ip, c.cidr) IS DISTINCT FROM c.esperado;

  IF _errados IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 27: ip_in_cidr respondeu errado para: %', _errados;
  END IF;

  RAISE NOTICE 'OK: restricao por IP compara IPv4 e IPv6 como endereco';
END;
$$;

-- =============================================================================
-- 28) A-015: papel na organizacao — hierarquia completa e vinculo morto
-- -----------------------------------------------------------------------------
-- `has_org_role` divergiu entre producao e replay: uma versao esquecia o
-- `manager`, a outra deixava passar quem tinha sido removido ou desligado.
-- =============================================================================
DO $$
DECLARE
  _org uuid := gen_random_uuid();
  _dono uuid := gen_random_uuid();
  _papeis text[] := ARRAY['viewer', 'sdr', 'manager', 'admin'];
  _ids uuid[] := ARRAY[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  _i integer;
  _j integer;
  _estado integer;
BEGIN
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  INSERT INTO auth.users (id, email, instance_id, aud, role)
  SELECT u, 'a015-papel-' || u || '@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'
    FROM unnest(_ids || _dono) u;
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard papel', 'guard-papel-' || substr(_org::text, 1, 8), _dono);
  FOR _i IN 1..4 LOOP
    INSERT INTO public.organization_members (organization_id, user_id, role)
    VALUES (_org, _ids[_i], _papeis[_i]::public.app_role);
  END LOOP;

  -- Vinculo ativo: cada papel alcanca o proprio degrau e os de baixo.
  FOR _i IN 1..4 LOOP
    FOR _j IN 1..4 LOOP
      IF public.has_org_role(_org, _ids[_i], _papeis[_j]::public.app_role) IS DISTINCT FROM (_i >= _j) THEN
        RAISE EXCEPTION 'FALHOU 28: % exigindo % deveria dar %', _papeis[_i], _papeis[_j], (_i >= _j);
      END IF;
    END LOOP;
  END LOOP;

  -- Removido (lixeira) e desligado pelo AD: nenhum degrau, nem viewer.
  FOR _estado IN 1..2 LOOP
    UPDATE public.organization_members
       SET deleted_at = CASE _estado WHEN 1 THEN now() END,
           scim_active = (_estado = 1)
     WHERE organization_id = _org;
    FOR _i IN 1..4 LOOP
      FOR _j IN 1..4 LOOP
        IF public.has_org_role(_org, _ids[_i], _papeis[_j]::public.app_role) THEN
          RAISE EXCEPTION 'FALHOU 28b: vinculo % de % ainda passa como %',
            CASE _estado WHEN 1 THEN 'removido' ELSE 'desligado pelo AD' END, _papeis[_i], _papeis[_j];
        END IF;
      END LOOP;
    END LOOP;
    -- O dono nao pode ficar trancado fora da propria organizacao.
    IF NOT public.has_org_role(_org, _dono, 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'FALHOU 28c: o dono perdeu o papel de admin';
    END IF;
  END LOOP;

  RAISE NOTICE 'OK: hierarquia de papeis completa e vinculo morto sem papel';
END;
$$;

-- =============================================================================
-- 50) E009 / A-015: as demais funcoes de vinculo e de papel
-- -----------------------------------------------------------------------------
-- `has_permission` (17) e `has_org_role` (28) ja tinham prova. `is_org_member`,
-- `has_role` e `pode_ver_registro` decidem leitura nas policias e nao tinham.
-- =============================================================================
DO $$
DECLARE
  _org uuid := gen_random_uuid();
  _outra uuid := gen_random_uuid();
  _time uuid := gen_random_uuid();
  _dono uuid := gen_random_uuid();
  _fora uuid := gen_random_uuid();
  _viewer uuid := gen_random_uuid();
  _sdr uuid := gen_random_uuid();
  _manager uuid := gen_random_uuid();
  _admin uuid := gen_random_uuid();
  _u uuid;
  _estado integer;
BEGIN
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  INSERT INTO auth.users (id, email, instance_id, aud, role)
  SELECT u, 'e009-' || u || '@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'
    FROM unnest(ARRAY[_dono, _fora, _viewer, _sdr, _manager, _admin]) u;
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard E009', 'guard-e009-' || substr(_org::text, 1, 8), _dono),
         (_outra, 'Guard E009 outra', 'guard-e009-' || substr(_outra::text, 1, 8), _fora);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _viewer, 'viewer'), (_org, _sdr, 'sdr'), (_org, _manager, 'manager'), (_org, _admin, 'admin');
  INSERT INTO public.teams (id, organization_id, name, created_by)
  VALUES (_time, _org, 'Guard E009', _dono);
  INSERT INTO public.team_members (team_id, user_id, organization_id, added_by)
  VALUES (_time, _sdr, _org, _dono), (_time, _manager, _org, _dono);

  -- is_org_member: todo papel vivo e o dono sim; quem e de outra organizacao nao.
  FOREACH _u IN ARRAY ARRAY[_dono, _viewer, _sdr, _manager, _admin] LOOP
    IF NOT public.is_org_member(_org, _u) THEN
      RAISE EXCEPTION 'FALHOU 50a: membro ativo nao e reconhecido';
    END IF;
  END LOOP;
  IF public.is_org_member(_org, _fora) OR public.is_org_member(_outra, _admin) THEN
    RAISE EXCEPTION 'FALHOU 50b: vinculo de uma organizacao vale em outra';
  END IF;

  -- has_role e o papel de PLATAFORMA: admin de organizacao nao e admin de plataforma.
  IF public.has_role(_admin, 'admin'::public.app_role) OR public.has_role(_dono, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'FALHOU 50c: admin de organizacao passou como admin de plataforma';
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_fora, 'admin');
  IF NOT public.has_role(_fora, 'admin'::public.app_role)
     OR public.has_role(_viewer, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'FALHOU 50d: has_role nao segue user_roles';
  END IF;

  -- pode_ver_registro: sem sessao ninguem ve.
  IF public.pode_ver_registro('org', _sdr, _org) THEN
    RAISE EXCEPTION 'FALHOU 50e: chamada sem usuario ve registro';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', _sdr::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _sdr::text, 'role', 'authenticated')::text, true);
  IF NOT (public.pode_ver_registro('private', _sdr, _org)
          AND public.pode_ver_registro('org', _admin, _org)
          AND public.pode_ver_registro(NULL, _admin, _org)
          AND public.pode_ver_registro('team', _manager, _org)) THEN
    RAISE EXCEPTION 'FALHOU 50f: membro nao ve o proprio, o da organizacao ou o do time';
  END IF;
  IF public.pode_ver_registro('private', _manager, _org)
     OR public.pode_ver_registro('team', _admin, _org) THEN
    RAISE EXCEPTION 'FALHOU 50g: membro ve registro privado ou de time alheio';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', _viewer::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _viewer::text, 'role', 'authenticated')::text, true);
  IF public.pode_ver_registro('team', _manager, _org) THEN
    RAISE EXCEPTION 'FALHOU 50h: quem nao e do time ve registro do time';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', _fora::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', _fora::text, 'role', 'authenticated')::text, true);
  IF public.pode_ver_registro('org', _sdr, _org) OR public.pode_ver_registro(NULL, _sdr, _org) THEN
    RAISE EXCEPTION 'FALHOU 50i: usuario de outra organizacao ve registro';
  END IF;

  -- Vinculo na lixeira (1) ou desligado pelo AD (2): deixa de ser membro e de ver.
  FOR _estado IN 1..2 LOOP
    PERFORM set_config('request.jwt.claims', '', true);
    PERFORM set_config('request.jwt.claim.sub', '', true);
    UPDATE public.organization_members
       SET deleted_at = CASE _estado WHEN 1 THEN now() END,
           scim_active = (_estado = 1)
     WHERE organization_id = _org AND user_id = _sdr;
    IF public.is_org_member(_org, _sdr) THEN
      RAISE EXCEPTION 'FALHOU 50j: vinculo morto (%) ainda e membro', _estado;
    END IF;
    PERFORM set_config('request.jwt.claim.sub', _sdr::text, true);
    PERFORM set_config('request.jwt.claims', json_build_object('sub', _sdr::text, 'role', 'authenticated')::text, true);
    IF public.pode_ver_registro('org', _admin, _org) OR public.pode_ver_registro('team', _manager, _org) THEN
      RAISE EXCEPTION 'FALHOU 50k: vinculo morto (%) ainda ve registro', _estado;
    END IF;
  END LOOP;

  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  RAISE NOTICE 'OK: is_org_member, has_role e pode_ver_registro';
END;
$$;

-- =============================================================================
-- 30) A-001: variavel de papel vazia na conexao nao pode recusar o service_role
-- =============================================================================
DO $guarda$
DECLARE
  _org uuid := gen_random_uuid();
  _dono uuid := gen_random_uuid();
  _canal uuid;
BEGIN
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (_dono, 'canal-' || _dono || '@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard canal', 'guard-canal-' || substr(_org::text, 1, 8), _dono);
  INSERT INTO public.message_channels (organization_id, channel, name, account_ref, secret_ciphertext)
  VALUES (_org, 'sms', 'guard', 'guard', 'x')
  RETURNING id INTO _canal;

  PERFORM set_config('request.jwt.claim.role', '', true);
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  BEGIN
    PERFORM public.message_channel_secret(_canal);
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE EXCEPTION 'FALHOU 30: variavel de papel vazia fez o service_role ser recusado';
    -- Passado o portao, a decifragem pode falhar aqui (sem segredo no cofre):
    -- o que se prova e' so' o portao.
    WHEN OTHERS THEN NULL;
  END;
  PERFORM set_config('request.jwt.claims', '', true);
  RAISE NOTICE 'OK: credencial de canal ignora variavel de papel vazia';
END;
$guarda$;

-- =============================================================================
-- 29) A-001: a consulta MCP nao alcanca cofre nem auth
-- -----------------------------------------------------------------------------
-- A barreira e' o papel dono da funcao, nao a lista de palavras: parte dos casos
-- abaixo passava pela lista (aspas, comentario, escape unicode, consulta dentro
-- de texto). Roda como `service_role`, que e' como a edge `mcp-query` chama.
-- Tambem cobre o que a chamada nao pode ler nem deixar para tras: segredo da
-- requisicao em GUC, GUC alterado e advisory lock na conexao do pool.
-- Tem de ser o ULTIMO bloco (com o 29l): `run_readonly_query` deixa a transacao
-- somente leitura.
-- =============================================================================
DO $guarda$
DECLARE
  _consulta text;
  _passaram text[] := ARRAY[]::text[];
  _org uuid := gen_random_uuid();
  _dono uuid := gen_random_uuid();
  _r jsonb;
  _antes text;
BEGIN
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (_dono, 'a001-' || _dono || '@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard A-001', 'guard-a001-' || substr(_org::text, 1, 8), _dono);

  IF NOT EXISTS (
    SELECT 1
      FROM pg_proc p
      JOIN pg_roles r ON r.oid = p.proowner
     WHERE p.oid = 'public.run_readonly_query(text,integer)'::regprocedure
       AND p.prosecdef
       AND r.rolname = 'mcp_leitor'
       AND NOT r.rolsuper
       AND NOT r.rolcanlogin
  ) THEN
    RAISE EXCEPTION 'FALHOU 29c: run_readonly_query deixou de rodar como o papel de leitura mcp_leitor';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_auth_members WHERE member = 'mcp_leitor'::regrole) THEN
    RAISE EXCEPTION 'FALHOU 29d: mcp_leitor virou membro de outro papel e herda o alcance dele';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_class c
     WHERE c.relnamespace = 'public'::regnamespace
       AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
       AND has_table_privilege('mcp_leitor', c.oid, 'INSERT, UPDATE, DELETE, TRUNCATE')
  ) THEN
    RAISE EXCEPTION 'FALHOU 29e: mcp_leitor ganhou escrita em public';
  END IF;

  -- Funcao SECURITY DEFINER de outro dono, executavel por ele, seria a saida.
  IF EXISTS (
    SELECT 1 FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.prosecdef
       AND p.proowner <> 'mcp_leitor'::regrole
       AND has_function_privilege('mcp_leitor', p.oid, 'EXECUTE')
  ) THEN
    RAISE EXCEPTION 'FALHOU 29f: mcp_leitor executa funcao SECURITY DEFINER de outro dono';
  END IF;

  -- Tabela nova em `public` nasce legivel pelo diagnostico.
  CREATE TABLE public.guarda_a001_nova (id integer);
  IF NOT has_table_privilege('mcp_leitor', 'public.guarda_a001_nova', 'SELECT') THEN
    RAISE EXCEPTION 'FALHOU 29g: tabela nova nao fica legivel para a consulta MCP';
  END IF;
  DROP TABLE public.guarda_a001_nova;

  SET LOCAL ROLE service_role;

  FOREACH _consulta IN ARRAY ARRAY[
    $q$select * from auth.users$q$,
    $q$select * from "auth"."users"$q$,
    $q$select * from "auth".refresh_tokens$q$,
    $q$select * from auth/**/.users$q$,
    $q$select * from U&"\0061uth".users$q$,
    $q$select * from "vault".secrets$q$,
    $q$select * from "vault"."decrypted_secrets"$q$,
    $q$select query_to_xml('select * from auth.users', false, false, '')$q$,
    $q$select query_to_xml('select * from vault.decrypted_secrets', false, false, '')$q$,
    $q$select query_to_xml('select * from pg_authid', false, false, '')$q$,
    $q$select set_config('role', 'service_role', true)$q$
  ] LOOP
    BEGIN
      PERFORM public.run_readonly_query(_consulta);
      _passaram := _passaram || _consulta;
    EXCEPTION WHEN insufficient_privilege THEN NULL;  -- 42501: recusa esperada
    END;
  END LOOP;

  IF array_length(_passaram, 1) IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 29: a consulta MCP aceitou: %', array_to_string(_passaram, ' | ');
  END IF;

  -- Varias instrucoes: a aspa simples dentro de "..." ou $$...$$ esconde o `;`
  -- do portao de texto. Um cursor WITH HOLD criado aqui seria executado no
  -- COMMIT como service_role, fora do papel de leitura.
  FOREACH _consulta IN ARRAY ARRAY[
    $q$select 1 as "'") as a) as t; declare guarda_a001_preso_1 cursor with hold for select to_jsonb(query_to_xml('select public.audit_stream_passphrase()', false, false, '')::text); select 1 from (select * from (select 1 as "'"$q$,
    $q$select $$'$$) as a) as t; declare guarda_a001_preso_2 cursor with hold for select 1; select 1 from (select * from (select $$'$$$q$
  ] LOOP
    BEGIN
      PERFORM public.run_readonly_query(_consulta);
      _passaram := _passaram || _consulta;
    EXCEPTION WHEN invalid_cursor_definition THEN NULL;  -- 42P11: mais de uma instrucao
    END;
  END LOOP;

  IF array_length(_passaram, 1) IS NOT NULL
     OR EXISTS (SELECT 1 FROM pg_cursors WHERE name LIKE 'guarda_a001_preso%') THEN
    RAISE EXCEPTION 'FALHOU 29h: a consulta MCP executou mais de uma instrucao: %', array_to_string(_passaram, ' | ');
  END IF;

  -- A requisicao chega com a chave service_role em `request.headers`, e o
  -- PostgREST pode deixar o segredo JWT em `app.settings.jwt_secret`.
  PERFORM set_config('request.headers', '{"apikey":"guarda-segredo-cabecalho"}', true);
  PERFORM set_config('request.cookies', '{"s":"guarda-segredo-cookie"}', true);
  PERFORM set_config('request.jwt.claims', '{"m":"guarda-segredo-claims"}', true);
  PERFORM set_config('app.settings.jwt_secret', 'guarda-segredo-jwt', true);
  _r := public.run_readonly_query($q$select concat_ws(' ',
          current_setting('request.headers', true), current_setting('request.cookies', true),
          current_setting('request.jwt.claims', true), current_setting('app.settings.jwt_secret', true)) as visto$q$);
  PERFORM set_config('request.jwt.claims', '', true);
  IF _r -> 0 ->> 'visto' IS NULL OR _r -> 0 ->> 'visto' LIKE '%guarda-segredo%' THEN
    RAISE EXCEPTION 'FALHOU 29i: a consulta MCP le segredo da requisicao: %', _r;
  END IF;

  -- O que a consulta grava em GUC nao pode sobrar: na producao a conexao volta
  -- ao pool e vale para a requisicao seguinte, de outro usuario.
  _antes := concat_ws('|', current_setting('row_security'), current_setting('work_mem'),
                      nullif(current_setting('response.headers', true), ''));
  PERFORM public.run_readonly_query($q$select set_config('row_security', 'off', false),
          set_config('work_mem', '65MB', false), set_config('response.headers', '[{"X-Guarda":"1"}]', true)$q$);
  IF concat_ws('|', current_setting('row_security'), current_setting('work_mem'),
               nullif(current_setting('response.headers', true), '')) IS DISTINCT FROM _antes THEN
    RAISE EXCEPTION 'FALHOU 29j: a consulta MCP deixou GUC alterado: %',
      concat_ws('|', current_setting('row_security'), current_setting('work_mem'),
                current_setting('response.headers', true));
  END IF;

  -- Advisory lock de sessao sobrevive ate a rollback: com a consulta certa e com
  -- a que falha depois de pegar o lock.
  PERFORM public.run_readonly_query('select pg_advisory_lock(29001)');
  IF EXISTS (SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND objid = 29001 AND pid = pg_backend_pid()) THEN
    RAISE EXCEPTION 'FALHOU 29k: a consulta MCP deixou advisory lock preso na conexao';
  END IF;
  BEGIN
    PERFORM public.run_readonly_query('select pg_advisory_lock(29002)::text::int');
    RAISE EXCEPTION 'FALHOU 29k: o caso de erro nao falhou';
  EXCEPTION WHEN invalid_text_representation THEN NULL;  -- 22P02: esperado
  END;
  IF EXISTS (SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND objid = 29002 AND pid = pg_backend_pid()) THEN
    RAISE EXCEPTION 'FALHOU 29k: a consulta MCP que falha deixou advisory lock preso na conexao';
  END IF;

  -- O diagnostico continua enxergando `public` (todas as organizacoes) e catalogo.
  _r := public.run_readonly_query(format('select name from public.organizations where id = %L', _org));
  IF _r -> 0 ->> 'name' IS DISTINCT FROM 'Guard A-001' THEN
    RAISE EXCEPTION 'FALHOU 29b: a consulta MCP parou de enxergar as linhas de public (RLS)';
  END IF;
  PERFORM public.run_readonly_query($q$select table_name from information_schema.tables where table_schema = 'public'$q$);
  PERFORM public.run_readonly_query('select proname, prosrc from pg_catalog.pg_proc limit 5');

  RESET ROLE;

  RAISE NOTICE 'OK: consulta MCP so le public e catalogo';
END;
$guarda$;

-- 29l: o lock tambem e' solto quando o tempo limite cancela a consulta. Comando
-- a parte porque `statement_timeout` so' arma no inicio de cada comando.
SET LOCAL statement_timeout = '1s';
DO $guarda$
BEGIN
  SET LOCAL ROLE service_role;
  BEGIN
    PERFORM public.run_readonly_query('select pg_advisory_lock(29003), pg_sleep(5)');
    RAISE EXCEPTION 'FALHOU 29l: o tempo limite nao cancelou a consulta';
  EXCEPTION WHEN query_canceled THEN NULL;  -- 57014: esperado
  END;
  IF EXISTS (SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND objid = 29003 AND pid = pg_backend_pid()) THEN
    RAISE EXCEPTION 'FALHOU 29l: a consulta MCP cancelada deixou advisory lock preso na conexao';
  END IF;
  RESET ROLE;
  RAISE NOTICE 'OK: consulta MCP nao deixa estado na conexao';
END;
$guarda$;

ROLLBACK;

BEGIN;

-- =============================================================================
-- E011: segundo fator nas demais escritas e funcoes de administracao
-- -----------------------------------------------------------------------------
-- Completa a A-009 (bloco 10): webhooks, integracoes, matriz de papeis, tokens de
-- BI e as funcoes SECURITY DEFINER de administracao. Uma funcao redefinida por
-- migration posterior sem a chamada falha aqui. Transacao propria: os blocos do
-- MCP deixam a anterior em somente leitura.
-- =============================================================================
DO $guarda$
DECLARE
  _admin uuid := 'e0110000-0000-4000-8000-000000000001';
  _sdr   uuid := 'e0110000-0000-4000-8000-000000000002';
  _org   uuid := 'e0110000-0000-4000-8000-000000000003';
  _aal1  text;
  _aal2  text;
  _funcoes text[] := ARRAY[
    'admin_apagar_novidade', 'admin_conceder_papel_global', 'admin_revogar_papel_global',
    'admin_salvar_novidade', 'apply_retry_advisory', 'apply_sla_recommendation',
    'audit_stream_delete', 'audit_stream_save', 'create_dsar_request', 'dismiss_retry_advisory',
    'evaluate_partition_policies', 'excluir_workspace', 'export_audit_logs', 'export_subject_data',
    'fulfill_dsar_request', 'generate_scim_token', 'limpar_restos_de_empresa_apagada',
    'lixeira_excluir_definitivo', 'lixeira_restaurar', 'message_channel_save',
    'reatribuir_registros',
    'replay_web_dead_letter_batch', 'reset_circuit_breaker', 'rollback_retry_advisory',
    'set_org_cnpj_auto_enrich', 'set_org_credit_budget', 'set_org_mfa_required', 'set_pii_rule',
    'set_places_api_new_flag', 'set_require_admin_mfa_flag', 'transferir_propriedade',
    'treinar_lead_score_modelo'];
  _nome text;
  _args text;
  _faltando text;
  _sql text;
  _n integer;
BEGIN
  -- a) tabela em que so administrador/gestor grava cobra o segundo fator em toda
  --    escrita: na propria politica ou numa politica restritiva do mesmo comando.
  WITH escrita AS (
    SELECT p.polrelid, c.cmd,
           coalesce(pg_get_expr(p.polqual, p.polrelid), '') || ' '
             || coalesce(pg_get_expr(p.polwithcheck, p.polrelid), '') AS regra
      FROM pg_policy p
      JOIN pg_class t ON t.oid = p.polrelid AND t.relnamespace = 'public'::regnamespace
      CROSS JOIN LATERAL unnest(
        CASE p.polcmd WHEN '*' THEN ARRAY['a','w','d'] ELSE ARRAY[p.polcmd::text] END) AS c(cmd)
     WHERE p.polpermissive AND p.polcmd <> 'r'
       AND p.polroles <> ARRAY[(SELECT oid FROM pg_roles WHERE rolname = 'service_role')]
  ), restrita AS (
    SELECT polrelid FROM escrita GROUP BY polrelid
    HAVING bool_and(regra ~ '''(admin|manager)''::app_role'
                    AND regra !~ '''(sdr|viewer)''::app_role')
  )
  SELECT string_agg(DISTINCT e.polrelid::regclass::text || ' [' || e.cmd || ']', ', ')
    INTO _faltando
    FROM escrita e
    JOIN restrita USING (polrelid)
   WHERE e.regra NOT LIKE '%aal2%'
     AND NOT EXISTS (
       SELECT 1 FROM pg_policy r
        WHERE r.polrelid = e.polrelid AND NOT r.polpermissive
          AND r.polcmd::text IN (e.cmd, '*')
          AND coalesce(pg_get_expr(r.polqual, r.polrelid), '')
              || coalesce(pg_get_expr(r.polwithcheck, r.polrelid), '') LIKE '%aal2%');
  IF _faltando IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU E011a: escrita de administrador sem segundo fator em %', _faltando;
  END IF;

  IF has_function_privilege('authenticated', 'public.exigir_aal2_admin()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.exigir_aal2_admin()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU E011b: exigir_aal2_admin exposta pela API';
  END IF;

  DELETE FROM public.feature_flags WHERE flag_key = 'require_admin_mfa';
  INSERT INTO public.feature_flags (flag_key, is_enabled, organization_id)
  VALUES ('require_admin_mfa', true, NULL);

  INSERT INTO auth.users (id, email, instance_id, aud, role)
  VALUES (_admin, 'e011-admin@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
         (_sdr, 'e011-sdr@guard.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.organizations (id, name, slug, owner_id)
  VALUES (_org, 'Guard E011', 'guard-e011', _admin);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _sdr, 'sdr') ON CONFLICT DO NOTHING;
  INSERT INTO public.org_integrations (organization_id, provider) VALUES (_org, 'hubspot');
  INSERT INTO public.pii_redaction_rules (organization_id, category) VALUES (_org, 'email');

  _aal1 := json_build_object('sub', _admin, 'aal', 'aal1', 'role', 'authenticated')::text;
  _aal2 := json_build_object('sub', _admin, 'aal', 'aal2', 'role', 'authenticated')::text;

  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
  PERFORM set_config('request.jwt.claims', _aal1, true);

  -- b) admin sem segundo fator nao grava nas tabelas
  FOREACH _sql IN ARRAY ARRAY[
    format('INSERT INTO public.webhooks (organization_id, name, url) VALUES (%L, ''e011'', ''https://exemplo.com/e011'')', _org),
    format('INSERT INTO public.org_integrations (organization_id, provider) VALUES (%L, ''pipedrive'')', _org),
    format('INSERT INTO public.role_permissions (organization_id, role, resource) VALUES (%L, ''sdr'', ''deals'')', _org),
    format('INSERT INTO public.bi_embed_tokens (organization_id, name, token_prefix, token_hash, created_by) VALUES (%L, ''e011'', ''e011'', ''e011-hash'', %L)', _org, _admin),
    format('INSERT INTO public.pii_redaction_rules (organization_id, category) VALUES (%L, ''cpf'')', _org),
    format('INSERT INTO public.teams (organization_id, name) VALUES (%L, ''e011-admin'')', _org),
    format('INSERT INTO public.email_accounts (scope_type, organization_id, provider, email) VALUES (''organization'', %L, ''gmail'', ''e011@guard.local'')', _org)
  ] LOOP
    BEGIN
      EXECUTE _sql;
      RAISE EXCEPTION 'FALHOU E011c: admin sem segundo fator gravou: %', _sql;
    EXCEPTION WHEN insufficient_privilege THEN NULL;  -- 42501: esperado
    END;
  END LOOP;

  UPDATE public.org_integrations SET provider = provider WHERE organization_id = _org;
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n <> 0 THEN
    RAISE EXCEPTION 'FALHOU E011d: admin sem segundo fator alterou integracao';
  END IF;
  SELECT count(*) INTO _n FROM public.org_integrations WHERE organization_id = _org;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU E011e: a leitura de integracoes passou a exigir segundo fator';
  END IF;
  UPDATE public.pii_redaction_rules SET enabled = false WHERE organization_id = _org;
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n <> 0 THEN
    RAISE EXCEPTION 'FALHOU E011d: admin sem segundo fator alterou regra de dados pessoais';
  END IF;
  SELECT count(*) INTO _n FROM public.pii_redaction_rules WHERE organization_id = _org;
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU E011e: a leitura das regras passou a exigir segundo fator';
  END IF;

  -- c) nem chama as funcoes de administracao (a trava vem antes dos argumentos)
  FOREACH _nome IN ARRAY _funcoes LOOP
    SELECT coalesce(string_agg('NULL::' || t.tipo::regtype::text, ', ' ORDER BY t.pos), '')
      INTO _args
      FROM pg_proc p
      LEFT JOIN LATERAL unnest(p.proargtypes::oid[]) WITH ORDINALITY AS t(tipo, pos) ON true
     WHERE p.pronamespace = 'public'::regnamespace AND p.proname = _nome
       AND t.tipo IS NOT NULL;
    BEGIN
      EXECUTE format('SELECT * FROM public.%I(%s)', _nome, _args);
      RAISE EXCEPTION 'FALHOU E011f: % aceitou administrador sem segundo fator', _nome;
    EXCEPTION WHEN insufficient_privilege THEN
      IF SQLERRM <> 'segundo fator obrigatorio para administradores' THEN
        RAISE EXCEPTION 'FALHOU E011f: % sem a trava de segundo fator (%)', _nome, SQLERRM;
      END IF;
    END;
  END LOOP;

  -- d) com segundo fator o admin grava e chama
  PERFORM set_config('request.jwt.claims', _aal2, true);
  INSERT INTO public.webhooks (organization_id, name, url)
  VALUES (_org, 'e011', 'https://exemplo.com/e011');
  PERFORM public.audit_stream_delete(gen_random_uuid());

  -- e) quem nao e' administrador nao passa a precisar de segundo fator
  PERFORM set_config('request.jwt.claim.sub', _sdr::text, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', _sdr, 'aal', 'aal1', 'role', 'authenticated')::text, true);
  PERFORM public.audit_stream_delete(gen_random_uuid());
  -- gestor (nao administrador) segue criando equipe so com senha
  RESET ROLE;
  UPDATE public.organization_members SET role = 'manager'
   WHERE organization_id = _org AND user_id = _sdr;
  SET LOCAL ROLE authenticated;
  INSERT INTO public.teams (organization_id, name) VALUES (_org, 'e011-gestor');

  -- f) interruptor desligado: admin volta a entrar so' com senha
  RESET ROLE;
  UPDATE public.feature_flags SET is_enabled = false WHERE flag_key = 'require_admin_mfa';
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
  PERFORM set_config('request.jwt.claims', _aal1, true);
  PERFORM public.audit_stream_delete(gen_random_uuid());
  RESET ROLE;

  RAISE NOTICE 'OK: segundo fator nas escritas e funcoes de administracao';
END;
$guarda$;

ROLLBACK;

-- =============================================================================
-- 161) E161 (A-125, Q04-J5): metas, ranking e regras do funil
-- -----------------------------------------------------------------------------
-- Cada arquivo abre a propria transacao e termina em ROLLBACK. Entram por aqui
-- porque este guard ja roda no job `shadow` de db-migrations.yml.
-- =============================================================================
\ir check-metas-ranking.sql
\ir check-funil.sql
\ir check-empresa-obrigatoria.sql
\ir check-aviso-rotina.sql
\ir check-api-publica-lixeira.sql
\ir check-registro-de-exportacao.sql
