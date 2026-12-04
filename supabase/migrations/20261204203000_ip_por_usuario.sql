-- =============================================================================
-- IP por usuario, nao por organizacao (complemento do gate de IP da #436)
-- =============================================================================
-- `touch_last_known_ip` gravava um unico IP em `organizations.last_known_ip`.
-- Com mais de um usuario na org, o ultimo que entrava sobrescrevia o valor, e
-- `get_my_ip_status` (que le essa coluna) passava a mostrar o IP de OUTRA
-- pessoa na tela de Configuracoes. Como a tela e o que o admin usa para decidir
-- se pode ligar a restricao, o numero exibido podia nao ser o do admin.
--
-- Passa a gravar em `organization_members.last_known_ip`: cada vinculo guarda
-- o proprio IP. O valor em `organizations` continua sendo escrito porque e o
-- que telas e relatorios antigos leem como "ultimo acesso da org" — so deixa
-- de ser a fonte da verdade do status do usuario.
--
-- Dois caminhos ate aqui:
--   * a coluna em `organization_members` ja existe em alguns ambientes (foi
--     aparecendo nos tipos gerados), mas NAO existe em producao;
--   * onde nao existe, criamos.
ALTER TABLE public.organization_members
  ADD COLUMN IF NOT EXISTS last_known_ip text;

CREATE OR REPLACE FUNCTION public.touch_last_known_ip()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _ip text;
  _uid uuid := auth.uid();
  _org_id uuid;
BEGIN
  IF _uid IS NULL THEN RETURN; END IF;

  BEGIN
    _ip := split_part(
      COALESCE(
        current_setting('request.headers', true)::json ->> 'x-forwarded-for',
        current_setting('request.headers', true)::json ->> 'x-real-ip',
        ''
      ), ',', 1);
  EXCEPTION WHEN others THEN
    _ip := NULL;
  END;
  _ip := NULLIF(trim(COALESCE(_ip, '')), '');
  IF _ip IS NULL THEN RETURN; END IF;

  -- Por vinculo: cada usuario guarda o proprio IP.
  UPDATE public.organization_members
     SET last_known_ip = _ip
   WHERE user_id = _uid AND last_known_ip IS DISTINCT FROM _ip;

  -- Ultimo acesso da organizacao (compatibilidade com telas existentes).
  SELECT organization_id INTO _org_id
  FROM public.organization_members WHERE user_id = _uid LIMIT 1;
  IF _org_id IS NULL THEN RETURN; END IF;

  UPDATE public.organizations SET last_known_ip = _ip WHERE id = _org_id;
END;
$$;

-- `get_my_ip_status` passa a usar o IP DO PROPRIO USUARIO. Se ainda nao houver
-- uma leitura registrada para ele, cai no valor da org (comportamento antigo)
-- para nao degradar telas em contas que nunca abriram esta pagina.
CREATE OR REPLACE FUNCTION public.get_my_ip_status()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _org_id uuid;
  _ip text;
  _enabled boolean;
  _total int;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('allowed', true, 'enabled', false, 'ip', null, 'rules', 0);
  END IF;

  SELECT organization_id, last_known_ip INTO _org_id, _ip
  FROM public.organization_members WHERE user_id = _uid LIMIT 1;
  IF _org_id IS NULL THEN
    RETURN jsonb_build_object('allowed', true, 'enabled', false, 'ip', null, 'rules', 0);
  END IF;

  IF _ip IS NULL THEN
    SELECT last_known_ip INTO _ip FROM public.organizations WHERE id = _org_id;
  END IF;

  SELECT COALESCE(ip_allowlist_enabled, false) INTO _enabled
  FROM public.organizations WHERE id = _org_id;
  SELECT count(*) INTO _total FROM public.ip_allowlist WHERE organization_id = _org_id;

  RETURN jsonb_build_object(
    'allowed', public.is_ip_allowed(_org_id, _ip),
    'enabled', COALESCE(_enabled, false),
    'ip', _ip,
    'rules', _total
  );
END;
$$;

-- A mesma troca de corpo vale para o IP consultado pelo painel.
REVOKE ALL ON FUNCTION public.touch_last_known_ip() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.touch_last_known_ip() TO authenticated;
REVOKE ALL ON FUNCTION public.get_my_ip_status() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_my_ip_status() TO authenticated, service_role;