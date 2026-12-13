-- H3: politica de MFA obrigatorio POR ORGANIZACAO.
--
-- O que ja existia: `feature_flags.require_admin_mfa` + `admin_mfa_policy()`
-- obrigavam apenas quem tem papel de admin (global). Faltava o cliente decidir
-- por conta propria que TODO membro da sua organizacao precisa de segundo fator
-- — que e o que o questionario enterprise cobra ("MFA obrigatorio por org").
--
-- A coluna entra desligada (default false): nenhuma organizacao muda de
-- comportamento ate o administrador dela ligar o interruptor em Configuracoes.
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS mfa_required boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.organizations.mfa_required IS
  'H3: organizacao exige segundo fator (TOTP) de todos os membros. Entra desligada; liga/desliga por set_org_mfa_required().';

-- Leitura da politica para a organizacao ativa (qualquer membro pode ler, para
-- o proprio app saber que precisa bloquear a tela).
CREATE OR REPLACE FUNCTION public.org_mfa_policy(p_org_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _enforced boolean := false;
  _is_member boolean := false;
  _is_admin boolean := false;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT COALESCE(o.mfa_required, false) INTO _enforced
  FROM public.organizations o WHERE o.id = p_org_id;

  _is_member := public.is_org_member(p_org_id, _uid);
  IF _is_member THEN
    _is_admin := public.has_org_role(p_org_id, _uid, 'admin'::public.app_role);
  END IF;

  RETURN jsonb_build_object(
    'enforced', COALESCE(_enforced, false),
    'is_member', _is_member,
    'is_admin', _is_admin
  );
END;
$function$;

-- Interruptor: so administrador da organizacao liga/desliga. O caminho de
-- recuperacao de quem perdeu o aparelho e o admin da org desligar a politica.
CREATE OR REPLACE FUNCTION public.set_org_mfa_required(p_org_id uuid, p_required boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_org_role(p_org_id, _uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da organizacao' USING ERRCODE = '42501';
  END IF;

  UPDATE public.organizations SET mfa_required = COALESCE(p_required, false) WHERE id = p_org_id;

  RETURN jsonb_build_object('enforced', COALESCE(p_required, false));
END;
$function$;

REVOKE ALL ON FUNCTION public.org_mfa_policy(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_org_mfa_required(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.org_mfa_policy(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_org_mfa_required(uuid, boolean) TO authenticated, service_role;