-- Etapa 036 — teto de identificadores distintos por IP no controle de login.
--
-- Contexto: `supabase/functions/auth-rate-limit/index.ts` é chamada pelo
-- navegador (`src/hooks/useRateLimit.ts:99`) dentro do login, ANTES de existir
-- sessão. Exigir credencial de serviço quebraria o login; embutir o segredo no
-- bundle público é a armadilha que o plano manda evitar. O que resta
-- controlável no servidor é o custo do abuso: `check_auth_rate_limit` cria uma
-- linha em `auth_rate_limits` por identificador (`email|ip`), então um IP que
-- troca de e-mail a cada requisição grava sem limite.
--
-- Esta função conta quantos identificadores distintos um mesmo IP sondou
-- dentro da janela e sinaliza quando passa do teto. Os identificadores já
-- saem de `check_auth_rate_limit` no formato `email|ip`, então o IP é
-- recuperável pelo sufixo — é o mesmo valor que a edge manda em
-- `p_caller_ip`.

CREATE OR REPLACE FUNCTION public.check_auth_rate_limit_distinct_ips(
  p_identifier text,
  p_caller_ip text,
  p_max_identifiers integer DEFAULT 10
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_ip text := left(btrim(coalesce(p_caller_ip, '')), 64);
  v_window interval := make_interval(mins => 15);
  v_distintos integer;
BEGIN
  -- Sem IP confiável não há o que contar: a própria edge usa "unknown" quando
  -- o header não vem. Devolver liberado é o mesmo comportamento fail-open do
  -- caminho antigo; o teto por identificador continua valendo.
  IF v_ip = '' OR v_ip = 'unknown' THEN
    RETURN jsonb_build_object('distinct', 0, 'exceeded', false);
  END IF;

  SELECT count(*)::integer
    INTO v_distintos
    FROM public.auth_rate_limits
   WHERE identifier LIKE '%|' || v_ip
     AND last_attempt > now() - v_window;

  RETURN jsonb_build_object(
    'distinct', v_distintos,
    'exceeded', v_distintos >= greatest(coalesce(p_max_identifiers, 10), 1)
  );
END;
$function$;

COMMENT ON FUNCTION public.check_auth_rate_limit_distinct_ips(text, text, integer) IS
  'Etapa 036: conta identificadores distintos sondados por um IP na janela de 15min. Só service_role.';

REVOKE ALL ON FUNCTION public.check_auth_rate_limit_distinct_ips(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_auth_rate_limit_distinct_ips(text, text, integer) TO service_role;