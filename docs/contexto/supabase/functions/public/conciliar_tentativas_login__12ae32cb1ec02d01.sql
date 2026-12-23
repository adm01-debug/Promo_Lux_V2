CREATE OR REPLACE FUNCTION public.conciliar_tentativas_login()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
