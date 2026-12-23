CREATE OR REPLACE FUNCTION public.registrar_tentativa_login(p_email text, p_ip text, p_user_agent text, p_bloqueada boolean DEFAULT false, p_bloqueio_por_ip boolean DEFAULT false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
