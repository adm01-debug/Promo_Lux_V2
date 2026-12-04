-- Liga a allowlist de IP: ate aqui a regra existia, mas nada a aplicava.
--
-- Achado (gap H4): public.is_ip_allowed() foi criada em 20261122220000 e so era
-- chamada por get_my_ip_status(), que a propria tela de configuracao consulta
-- para mostrar o status. Com a flag ligada, um usuario fora da faixa continuava
-- lendo e gravando normalmente. Medido em 2026-12-04: 0 organizacoes com a flag
-- ligada, entao o bloqueio estava dormente -- esta migration nao muda o
-- comportamento das 7 orgs existentes e entra em vigor quando alguem ligar.
--
-- Onde o gate entra: nas funcoes que TODA consulta do usuario passa a avaliar
-- ao conferir o vinculo com a organizacao. RLS usa has_org_role/is_org_member
-- com auth.uid() (335 policies em public), e a checagem de papel via has_role.
-- Bloquear no vinculo em vez de em cada policy cobre os dois caminhos de uma vez:
--
--   * has_org_role(org, user, nivel)  -- vinculo + papel minimo
--   * is_org_member(org, user)        -- vinculo simples
--   * has_role(user, papel)           -- papel global (admin da plataforma)
--
-- E o mesmo ponto onde o soft delete por administrador ja decide se o chamador
-- e admin, entao um usuario barrado nao ganha poder por desvio lateral.
--
-- Fail-closed: sem IP conhecido ou com "request.headers" ausente (SQL direto,
-- job interno, edge function sem header), a funcao devolve false para org com
-- allowlist ligada e lista preenchida. Preferir barrar a deixar passar e a
-- escolha certa para um controle de seguranca.
--
-- Org sem a flag, ou com a flag e lista vazia, continua liberando tudo -- e o
-- comportamento de is_ip_allowed(), preservado intacto.
--
-- Nao mexe em canais anonimos: get_public_status/get_public_uptime/
-- get_survey_by_token/submit_survey_response nao passam por estas funcoes e
-- seguem abertos a quem nao faz login. service_role tambem nao e afetada,
-- porque nao ha auth.uid() e as policies de servi?o usam o predicado proprio.
-- =============================================================================

-- IP de origem do chamador, lido dos headers que o PostgREST repassa. NULL
-- quando nao ha header (SQL direto) -- e is_ip_allowed() trata NULL como fora
-- da faixa quando ha regra.
CREATE OR REPLACE FUNCTION public.current_request_ip()
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  _raw text;
BEGIN
  BEGIN
    _raw := COALESCE(
      current_setting('request.headers', true)::json ->> 'x-forwarded-for',
      current_setting('request.headers', true)::json ->> 'x-real-ip',
      ''
    );
  EXCEPTION WHEN others THEN
    _raw := '';
  END;
  _raw := trim(split_part(COALESCE(_raw, ''), ',', 1));
  RETURN NULLIF(_raw, '');
END;
$$;

REVOKE ALL ON FUNCTION public.current_request_ip() FROM public;
REVOKE ALL ON FUNCTION public.current_request_ip() FROM anon;
GRANT EXECUTE ON FUNCTION public.current_request_ip() TO authenticated, service_role;

-- Primeira org do usuario com a allowlist ligada. Com mais de uma, o usuario so
-- passa se o IP atender TODAS as orgs em que participa -- nao basta entrar por
-- uma. NULL = nenhuma org ligada, gate livre.
CREATE OR REPLACE FUNCTION public.ip_blocked_org(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT o.id
  FROM public.organization_members m
  JOIN public.organizations o ON o.id = m.organization_id
  WHERE m.user_id = _user_id
    AND COALESCE(o.ip_allowlist_enabled, false)
    AND NOT public.is_ip_allowed(o.id, public.current_request_ip())
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.ip_blocked_org(uuid) FROM public;
REVOKE ALL ON FUNCTION public.ip_blocked_org(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.ip_blocked_org(uuid) TO authenticated, service_role;

-- --- has_org_role: vinculo + papel minimo ---
CREATE OR REPLACE FUNCTION public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.ip_blocked_org(_user_id) IS NULL
    AND EXISTS(
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = _org_id AND m.user_id = _user_id
        AND ((_min_role = 'viewer'::app_role) OR
             (_min_role = 'sdr'::app_role AND m.role IN ('sdr','admin')) OR
             (_min_role = 'admin'::app_role AND m.role = 'admin'))
    );
$$;

-- --- is_org_member: vinculo simples ---
CREATE OR REPLACE FUNCTION public.is_org_member(_org_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.ip_blocked_org(_user_id) IS NULL
    AND EXISTS(
      SELECT 1 FROM public.organization_members
      WHERE organization_id = _org_id AND user_id = _user_id
    );
$$;

-- --- has_role: papel global ---
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.ip_blocked_org(_user_id) IS NULL
    AND EXISTS(
      SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
    );
$$;

-- O gate vale exatamente para os papeis de usuario e de servico: os mesmos que
-- ja executavam estas tres funcoes. Ajuste explicito para a troca de corpo nao
-- depender do que o CREATE OR REPLACE preserva.
REVOKE ALL ON FUNCTION public.has_org_role(uuid, uuid, app_role) FROM public, anon;
REVOKE ALL ON FUNCTION public.is_org_member(uuid, uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_org_role(uuid, uuid, app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;
