-- =============================================================================
-- Aviso de IP bloqueado (gap H4, complemento da #436)
-- =============================================================================
-- A #436 passou a bloquear de fato quem esta fora da allowlist, mas o efeito
-- visto pelo usuario era indistinguivel de um bug: as consultas voltam vazias
-- porque as policies retornam false, e nenhuma tela explicava o motivo. Sem
-- um sinal explicito o suporte atende "dados sumiram" em vez de "seu IP nao
-- esta liberado".
--
-- Esta funcao e o sinal: responde se o usuario esta bloqueado AGORA, com o IP
-- real da request (nao o `last_known_ip` gravado na org, que e compartilhado).
-- Ela nao depende de nenhuma policy, so de auth.uid(), entao continua
-- respondendo mesmo quando todo o resto esta bloqueado.

CREATE OR REPLACE FUNCTION public.get_my_ip_access()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _ip text;
  _org_id uuid;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('blocked', false, 'ip', null, 'org_id', null, 'rules', 0);
  END IF;

  _ip := public.current_request_ip();
  _org_id := public.ip_blocked_org(_uid);

  RETURN jsonb_build_object(
    'blocked', _org_id IS NOT NULL,
    'ip', _ip,
    'org_id', _org_id,
    'rules', CASE WHEN _org_id IS NULL THEN 0
                  ELSE (SELECT count(*) FROM public.ip_allowlist WHERE organization_id = _org_id)
             END
  );
END;
$$;

COMMENT ON FUNCTION public.get_my_ip_access() IS
  'Diz ao front se o usuario esta bloqueado pela allowlist de IP agora. Alimenta o aviso global; nao consulta policy, funciona mesmo bloqueado.';

REVOKE ALL ON FUNCTION public.get_my_ip_access() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_my_ip_access() TO authenticated, service_role;