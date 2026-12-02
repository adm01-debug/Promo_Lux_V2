-- Etapa 153 (achado G7-2): a obrigatoriedade de segundo fator para
-- administradores, prometida em docs/LGPD.md:33, ganha mecanismo de verdade.
--
-- Hoje src/contexts/AuthContext.tsx:13-21 so exige o codigo de quem JA cadastrou
-- um fator (nextLevel = 'aal2'); o papel do usuario nao entra na conta em ponto
-- nenhum. Administrador sem TOTP entra apenas com senha.
--
-- Decisao desta etapa (a mais conservadora e reversivel):
--   * O mecanismo existe e e completo, mas a politica entra DESLIGADA. Ligar e
--     desligar e um interruptor no banco (feature flag 'require_admin_mfa'),
--     nao um deploy — e esse e o caminho de recuperacao que o plano exige ter
--     ANTES de ligar a obrigatoriedade: se um administrador perder o
--     dispositivo, o dono desliga a flag e o acesso volta no proximo refresh.
--   * A flag e global, no padrao de 'use_places_api_new'
--     (20261130040000_places_api_new_flag_rpc.sql): feature_flags.flag_key tem
--     indice unico sem organization_id.
--   * Quem conta como administrador: papel 'admin' na plataforma (user_roles) ou
--     papel 'admin' em QUALQUER organizacao (organization_members) — e esse o
--     usuario que o documento de LGPD descreve como administrador.
--
-- A decisao de bloquear fica no front (e onde o fluxo de cadastro de TOTP do
-- Supabase vive); esta migration entrega a politica e o papel numa unica
-- resposta, para a tela nao precisar montar isso somando consultas.

CREATE OR REPLACE FUNCTION public.admin_mfa_policy()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _enforced boolean;
  _is_admin boolean;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT COALESCE(
    (SELECT f.is_enabled FROM public.feature_flags f WHERE f.flag_key = 'require_admin_mfa'),
    false
  ) INTO _enforced;

  SELECT (
    public.has_role(_uid, 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = _uid AND m.role = 'admin'::public.app_role
    )
  ) INTO _is_admin;

  RETURN jsonb_build_object(
    'enforced', _enforced,
    'is_admin', _is_admin,
    'enrollment_required', (_enforced AND _is_admin)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_mfa_policy() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_mfa_policy() TO authenticated, service_role;

-- Interruptor da politica. Escrita direta em feature_flags nao funciona: a
-- tabela so tem policy de SELECT e um UPDATE sem policy afeta zero linhas sem
-- erro (causa raiz corrigida na etapa 136).
CREATE OR REPLACE FUNCTION public.set_require_admin_mfa_flag(_enabled boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _row public.feature_flags%ROWTYPE;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas administrador da plataforma pode mudar a politica de MFA' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.feature_flags (flag_key, is_enabled, config)
  VALUES (
    'require_admin_mfa',
    COALESCE(_enabled, false),
    jsonb_build_object(
      'description', 'Etapa 153 — exige segundo fator cadastrado de quem tem papel admin (plataforma ou organizacao) antes de liberar o app.',
      'recovery', 'Desligar esta flag devolve o acesso ao administrador que perdeu o dispositivo.'
    )
  )
  ON CONFLICT (flag_key) DO UPDATE
    SET is_enabled = COALESCE(_enabled, false),
        updated_at = now()
  RETURNING * INTO _row;

  RETURN jsonb_build_object('flag_key', _row.flag_key, 'is_enabled', _row.is_enabled);
END;
$$;

REVOKE ALL ON FUNCTION public.set_require_admin_mfa_flag(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_require_admin_mfa_flag(boolean) TO authenticated;
