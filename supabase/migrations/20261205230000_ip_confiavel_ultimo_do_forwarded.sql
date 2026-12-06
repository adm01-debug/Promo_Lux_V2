-- Item 6 da reverificacao de 2026-12-05.
--
-- `current_request_ip()` e `touch_last_known_ip()` liam o PRIMEIRO elemento de
-- `x-forwarded-for`. Esse cabecalho e uma lista que o cliente tambem pode
-- enviar: o proxy do Supabase acrescenta o IP real no FIM da lista. Ler o
-- primeiro deixava qualquer requisicao forjar o IP e, com ele:
--   - furar a allowlist por organizacao (`ip_blocked_org`/`is_ip_allowed`);
--   - furar o limite por IP de `auth-rate-limit`;
--   - poluir `last_known_ip` da organizacao e do vinculo.
--
-- Correcao: `x-real-ip` (escrito pelo proxy) tem prioridade; senao usa o
-- ULTIMO elemento nao vazio de `x-forwarded-for`.
--
-- As duas funcoes sao recriadas com a mesma assinatura, modo e search_path;
-- os GRANTs existentes continuam valendo (CREATE OR REPLACE preserva a ACL).

CREATE OR REPLACE FUNCTION public.current_request_ip()
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  _real text;
  _fwd  text;
  _partes text[];
BEGIN
  BEGIN
    _real := current_setting('request.headers', true)::json ->> 'x-real-ip';
    _fwd  := current_setting('request.headers', true)::json ->> 'x-forwarded-for';
  EXCEPTION WHEN others THEN
    _real := NULL;
    _fwd  := NULL;
  END;

  IF NULLIF(trim(COALESCE(_real, '')), '') IS NOT NULL THEN
    RETURN trim(_real);
  END IF;

  -- string_to_array + filtro de vazios: o ultimo e o escrito pelo proxy.
  SELECT array_agg(p) INTO _partes
  FROM unnest(string_to_array(COALESCE(_fwd, ''), ',')) AS p
  WHERE NULLIF(trim(p), '') IS NOT NULL;

  IF _partes IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN trim(_partes[array_length(_partes, 1)]);
END;
$$;

REVOKE ALL ON FUNCTION public.current_request_ip() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_request_ip() TO authenticated, service_role;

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

  _ip := public.current_request_ip();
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

COMMENT ON FUNCTION public.current_request_ip() IS
  'IP do cliente: x-real-ip do proxy, senao o ULTIMO item de x-forwarded-for (o primeiro e forjavel pelo cliente).';
