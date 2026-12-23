-- =============================================================================
-- AU13 / A-022 (login): registro de tentativas de login
-- =============================================================================
-- Ate aqui nao existia historico de quem tentou entrar: `auth.audit_log_entries`
-- esta vazio em producao (0 linhas em 2026-12-23) e `auth_rate_limits` guarda so
-- um contador por e-mail+IP, expurgado em 7 dias.
--
-- Caminhos descartados:
--   * gatilho em `auth.users`/`auth.sessions`: schema gerenciado, barrado por
--     `scripts/check-migrations.sh`;
--   * hook "Password Verification Attempt" do Supabase: so nos planos Team e
--     Enterprise (custo novo).
--
-- Como funciona:
--   1. a edge `auth-rate-limit`, que ja roda no servidor antes de cada login por
--      senha, grava a tentativa como `pendente` (ou `bloqueado`);
--   2. `conciliar_tentativas_login()`, a cada minuto, LE `auth.sessions`: sessao
--      criada = `sucesso`; tentativa sem sessao em 3 minutos = `falha`.
-- O resultado nunca vem do navegador, entao a tela nao consegue forjar sucesso
-- nem falha. Login por Google (ou qualquer outro meio) aparece pela sessao, mesmo
-- sem ter passado pela edge.
--
-- Limite conhecido: erro de senha enviado DIRETO a API de Auth, sem passar pela
-- tela, nao deixa rastro no banco (mesma raiz do A-021). O sucesso deixa.
--
-- Sem expurgo de proposito: retencao apaga dado e e decisao do dono.

CREATE TABLE IF NOT EXISTS public.login_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  email text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ip text,
  user_agent text,
  metodo text NOT NULL DEFAULT 'password',
  resultado text NOT NULL DEFAULT 'pendente'
    CHECK (resultado IN ('pendente', 'sucesso', 'falha', 'bloqueado')),
  -- Pedidos repetidos durante o mesmo bloqueio somam aqui em vez de criar linha:
  -- senao um robo bloqueado encheria a tabela.
  repeticoes integer NOT NULL DEFAULT 1,
  ultima_em timestamptz NOT NULL DEFAULT now(),
  -- Sem FK: a sessao some no logout e o registro tem que ficar.
  session_id uuid UNIQUE
);

COMMENT ON TABLE public.login_attempts IS
  'Tentativas de login: quando, e-mail, IP, navegador, meio e resultado (sucesso, falha, bloqueado). O resultado vem das sessoes reais do Auth, nao da tela.';

CREATE INDEX IF NOT EXISTS idx_login_attempts_created_at ON public.login_attempts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_attempts_user_id ON public.login_attempts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_attempts_pendentes ON public.login_attempts (email, created_at DESC)
  WHERE resultado = 'pendente';

ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.login_attempts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.login_attempts TO service_role;

DROP POLICY IF EXISTS "Servico interno apenas" ON public.login_attempts;
CREATE POLICY "Servico interno apenas" ON public.login_attempts
  FOR ALL TO authenticated USING (false) WITH CHECK (false);

-- ---------------------------------------------------------------------------
-- 1) Gravacao, chamada pela edge auth-rate-limit
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.registrar_tentativa_login(
  p_email text,
  p_ip text,
  p_user_agent text,
  p_bloqueada boolean DEFAULT false,
  p_bloqueio_por_ip boolean DEFAULT false
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := left(lower(btrim(coalesce(p_email, ''))), 254);
  v_ip text := nullif(nullif(left(btrim(coalesce(p_ip, '')), 64), ''), 'unknown');
  v_repetida uuid;
BEGIN
  IF v_email = '' THEN
    RAISE EXCEPTION 'email obrigatorio' USING ERRCODE = '22023';
  END IF;

  IF p_bloqueada THEN
    SELECT a.id INTO v_repetida
      FROM public.login_attempts a
     WHERE a.resultado = 'bloqueado'
       AND a.created_at > now() - interval '15 minutes'
       AND a.ip IS NOT DISTINCT FROM v_ip
       AND (p_bloqueio_por_ip OR a.email = v_email)
     ORDER BY a.created_at DESC
     LIMIT 1;

    IF v_repetida IS NOT NULL THEN
      UPDATE public.login_attempts
         SET repeticoes = repeticoes + 1, ultima_em = now()
       WHERE id = v_repetida;
      RETURN;
    END IF;
  END IF;

  INSERT INTO public.login_attempts (email, user_id, ip, user_agent, resultado)
  VALUES (
    v_email,
    (SELECT u.id FROM auth.users u WHERE lower(u.email) = v_email LIMIT 1),
    v_ip,
    nullif(left(btrim(coalesce(p_user_agent, '')), 400), ''),
    CASE WHEN p_bloqueada THEN 'bloqueado' ELSE 'pendente' END
  );
END;
$$;

COMMENT ON FUNCTION public.registrar_tentativa_login(text, text, text, boolean, boolean) IS
  'Grava uma tentativa de login por senha. So service_role (edge auth-rate-limit).';
REVOKE ALL ON FUNCTION public.registrar_tentativa_login(text, text, text, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_tentativa_login(text, text, text, boolean, boolean) TO service_role;

-- ---------------------------------------------------------------------------
-- 2) Conciliacao com as sessoes reais
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.conciliar_tentativas_login()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sessao record;
  v_login record;
  v_tentativa uuid;
  v_total integer := 0;
  v_n integer;
BEGIN
  -- Duas execucoes ao mesmo tempo casariam a mesma sessao duas vezes.
  IF NOT pg_try_advisory_xact_lock(hashtext('conciliar_tentativas_login')) THEN
    RETURN 0;
  END IF;

  -- a) cada sessao nova e um login que deu certo
  FOR v_sessao IN
    SELECT s.id, s.user_id, s.created_at, host(s.ip) AS ip, s.user_agent,
           coalesce(lower(u.email), '(sem e-mail)') AS email,
           coalesce((SELECT c.authentication_method
                       FROM auth.mfa_amr_claims c
                      WHERE c.session_id = s.id
                        AND c.authentication_method NOT IN ('totp', 'phone', 'webauthn')
                      ORDER BY c.created_at
                      LIMIT 1), 'outro') AS metodo
      FROM auth.sessions s
      JOIN auth.users u ON u.id = s.user_id
     WHERE s.created_at > now() - interval '7 days'
       AND NOT EXISTS (SELECT 1 FROM public.login_attempts a WHERE a.session_id = s.id)
     ORDER BY s.created_at
  LOOP
    v_tentativa := NULL;
    IF v_sessao.metodo = 'password' THEN
      -- Mesmo IP primeiro: se um robo erra a senha enquanto o dono da conta
      -- entra, o sucesso e do dono e a tentativa do robo continua falha.
      SELECT a.id INTO v_tentativa
        FROM public.login_attempts a
       WHERE a.resultado = 'pendente'
         AND a.email = v_sessao.email
         AND a.created_at BETWEEN v_sessao.created_at - interval '3 minutes'
                              AND v_sessao.created_at + interval '5 seconds'
       ORDER BY (a.ip IS NOT DISTINCT FROM v_sessao.ip) DESC, a.created_at DESC
       LIMIT 1;
    END IF;

    IF v_tentativa IS NOT NULL THEN
      UPDATE public.login_attempts
         SET resultado = 'sucesso', user_id = v_sessao.user_id, session_id = v_sessao.id
       WHERE id = v_tentativa;
    ELSE
      INSERT INTO public.login_attempts
        (created_at, ultima_em, email, user_id, ip, user_agent, metodo, resultado, session_id)
      VALUES
        (v_sessao.created_at, v_sessao.created_at, v_sessao.email, v_sessao.user_id, v_sessao.ip,
         left(v_sessao.user_agent, 400), v_sessao.metodo, 'sucesso', v_sessao.id);
    END IF;
    v_total := v_total + 1;
  END LOOP;

  -- b) entrou e saiu antes desta rotina passar: a sessao ja foi apagada, mas
  --    `last_sign_in_at` prova que o login aconteceu
  FOR v_login IN
    SELECT u.id, u.last_sign_in_at, lower(u.email) AS email
      FROM auth.users u
     WHERE u.last_sign_in_at > now() - interval '1 day'
       AND NOT EXISTS (
         SELECT 1 FROM public.login_attempts a
          WHERE a.user_id = u.id AND a.resultado = 'sucesso'
            AND a.created_at BETWEEN u.last_sign_in_at - interval '3 minutes'
                                 AND u.last_sign_in_at + interval '5 seconds')
  LOOP
    UPDATE public.login_attempts
       SET resultado = 'sucesso', user_id = v_login.id
     WHERE id = (
       SELECT a.id FROM public.login_attempts a
        WHERE a.resultado = 'pendente' AND a.email = v_login.email
          AND a.created_at BETWEEN v_login.last_sign_in_at - interval '3 minutes'
                               AND v_login.last_sign_in_at + interval '5 seconds'
        ORDER BY a.created_at DESC LIMIT 1);
    GET DIAGNOSTICS v_n = ROW_COUNT;
    v_total := v_total + v_n;
  END LOOP;

  -- c) ninguem entrou em 3 minutos: a tentativa falhou
  UPDATE public.login_attempts
     SET resultado = 'falha'
   WHERE resultado = 'pendente' AND created_at < now() - interval '3 minutes';
  GET DIAGNOSTICS v_n = ROW_COUNT;

  RETURN v_total + v_n;
END;
$$;

COMMENT ON FUNCTION public.conciliar_tentativas_login() IS
  'Fecha tentativas de login pendentes comparando com auth.sessions. Job pg_cron conciliar-tentativas-login.';
REVOKE ALL ON FUNCTION public.conciliar_tentativas_login() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.conciliar_tentativas_login() TO service_role;

-- ---------------------------------------------------------------------------
-- 3) Leitura pelo administrador
-- ---------------------------------------------------------------------------
-- Cada admin ve as tentativas das pessoas da PROPRIA organizacao. E-mail que nao
-- pertence a ninguem de organizacao nenhuma so aparece para o admin da plataforma
-- (`has_role`): mostrar a todas as empresas vazaria e-mail de terceiro.
CREATE OR REPLACE FUNCTION public.read_login_attempts(
  _org_id uuid,
  _horas integer DEFAULT 168,
  _resultado text DEFAULT NULL,
  _limite integer DEFAULT 200
)
RETURNS TABLE (
  id uuid,
  criado_em timestamptz,
  ultima_em timestamptz,
  email text,
  conta_existe boolean,
  ip text,
  user_agent text,
  metodo text,
  resultado text,
  repeticoes integer,
  total_sucesso bigint,
  total_falha bigint,
  total_bloqueado bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plataforma boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'sem sessao' USING ERRCODE = '42501';
  END IF;
  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode ler tentativas de login' USING ERRCODE = '42501';
  END IF;
  v_plataforma := public.has_role(auth.uid(), 'admin'::public.app_role);

  RETURN QUERY
  WITH visiveis AS (
    SELECT a.*
      FROM public.login_attempts a
     WHERE a.created_at >= now() - make_interval(hours => least(greatest(coalesce(_horas, 168), 1), 8760))
       AND (
         EXISTS (SELECT 1 FROM public.organization_members m
                  WHERE m.organization_id = _org_id AND m.user_id = a.user_id)
         OR (v_plataforma AND NOT EXISTS (
              SELECT 1 FROM public.organization_members m WHERE m.user_id = a.user_id))
       )
  ), totais AS (
    SELECT count(*) FILTER (WHERE v.resultado = 'sucesso') AS s,
           count(*) FILTER (WHERE v.resultado = 'falha') AS f,
           count(*) FILTER (WHERE v.resultado = 'bloqueado') AS b
      FROM visiveis v
  )
  SELECT v.id, v.created_at, v.ultima_em, v.email, v.user_id IS NOT NULL,
         v.ip, v.user_agent, v.metodo, v.resultado, v.repeticoes, t.s, t.f, t.b
    FROM visiveis v CROSS JOIN totais t
   WHERE _resultado IS NULL OR v.resultado = _resultado
   ORDER BY v.created_at DESC, v.id
   LIMIT least(greatest(coalesce(_limite, 200), 1), 500);
END;
$$;

COMMENT ON FUNCTION public.read_login_attempts(uuid, integer, text, integer) IS
  'Tentativas de login visiveis ao admin da organizacao, com totais do periodo.';
REVOKE ALL ON FUNCTION public.read_login_attempts(uuid, integer, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.read_login_attempts(uuid, integer, text, integer) TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(j.jobname) FROM cron.job j WHERE j.jobname = 'conciliar-tentativas-login';
    PERFORM cron.schedule('conciliar-tentativas-login', '* * * * *',
      $CRON$SELECT public.conciliar_tentativas_login();$CRON$);
  END IF;
END $$;
