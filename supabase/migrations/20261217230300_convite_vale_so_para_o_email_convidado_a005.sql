-- =============================================================================
-- A-005 — convite de organização deixa de ser link ao portador
-- =============================================================================
-- Achado: `accept_org_invite` conferia só token, revogação, uso e validade.
-- Quem tivesse o link entrava — inclusive como `admin`, se esse fosse o papel do
-- convite. E a policy de leitura de `organization_invites` era
-- `is_org_member(...)`: qualquer membro, até só-leitura, lia a coluna `token` de
-- todos os convites e podia repassar o link de um convite de administrador.
--
-- Correção em três partes:
--   1. `organization_invites.email` — para quem o convite foi emitido. Criar
--      convite passa a exigir e-mail em formato válido (policy de INSERT).
--   2. `accept_org_invite` só aceita quando o e-mail da conta que está
--      aceitando bate com o do convite (comparação sem diferenciar maiúsculas e
--      espaços). Convite antigo, sem e-mail, para de ser aceito: a mensagem
--      manda pedir um novo ao administrador — é o que fecha o link ao portador
--      que já está na mão de alguém.
--   3. Ler convite (e com ele o token) vira coisa de admin da organização.
--
-- Mantido de propósito: o convite continua precisando de conta criada e sessão
-- iniciada (a função exige `auth.uid()`), e o papel continua vindo do convite.
--
-- ⚠️ Merge em `main` aplica em produção pelo Supabase Branching. Convite pendente
-- emitido antes desta migration deixa de ser aceito e precisa ser reemitido.
-- Decisão do dono.
-- =============================================================================

ALTER TABLE public.organization_invites
  ADD COLUMN IF NOT EXISTS email text;

COMMENT ON COLUMN public.organization_invites.email IS
  'E-mail para quem o convite foi emitido. accept_org_invite so aceita se bater com o e-mail da conta que esta aceitando (A-005). Nulo = convite de legado, que nao e mais aceito.';

CREATE INDEX IF NOT EXISTS organization_invites_email_idx
  ON public.organization_invites (lower(btrim(email)))
  WHERE email IS NOT NULL;

-- --- 0) e-mail chega normalizado -------------------------------------------
-- Gatilho ANTES da policy (BEFORE roda antes do WITH CHECK): o e-mail e gravado
-- sempre em minuscula e sem espaco nas pontas, para a comparacao do aceite ser
-- exata e para a tela nao precisar lembrar disso.
CREATE OR REPLACE FUNCTION public.normaliza_email_do_convite()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.email IS NOT NULL THEN
    NEW.email := lower(btrim(NEW.email));
    IF NEW.email = '' THEN
      NEW.email := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.normaliza_email_do_convite() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_organization_invites_normaliza_email ON public.organization_invites;
CREATE TRIGGER trg_organization_invites_normaliza_email
  BEFORE INSERT OR UPDATE OF email ON public.organization_invites
  FOR EACH ROW EXECUTE FUNCTION public.normaliza_email_do_convite();

-- --- 1) criar convite exige e-mail -----------------------------------------
DROP POLICY IF EXISTS "Admins can create invites" ON public.organization_invites;
DROP POLICY IF EXISTS "Admin cria convite com e-mail do convidado" ON public.organization_invites;
CREATE POLICY "Admin cria convite com e-mail do convidado" ON public.organization_invites
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND created_by = auth.uid()
    AND email IS NOT NULL
    AND btrim(email) <> ''
    AND btrim(email) ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    AND public.aal2_quando_mfa_obrigatorio()
  );

-- --- 2) ler convite (e o token) vira coisa de admin --------------------------
DROP POLICY IF EXISTS "Members can view invites" ON public.organization_invites;
DROP POLICY IF EXISTS "Admin da organizacao ve os convites" ON public.organization_invites;
CREATE POLICY "Admin da organizacao ve os convites" ON public.organization_invites
  FOR SELECT TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

-- --- 3) aceitar exige o e-mail do convite ------------------------------------
CREATE OR REPLACE FUNCTION public.accept_org_invite(_token text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_invite public.organization_invites;
  v_user uuid := auth.uid();
  v_email text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  SELECT * INTO v_invite
  FROM public.organization_invites
  WHERE token = _token
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Convite inválido';
  END IF;

  IF v_invite.revoked THEN
    RAISE EXCEPTION 'Convite revogado';
  END IF;

  IF v_invite.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Convite já utilizado';
  END IF;

  IF v_invite.expires_at < now() THEN
    RAISE EXCEPTION 'Convite expirado';
  END IF;

  -- A-005: o convite vale para uma pessoa, nao para quem tiver o link.
  IF v_invite.email IS NULL OR btrim(v_invite.email) = '' THEN
    RAISE EXCEPTION 'Convite antigo, sem e-mail: peça um convite novo ao administrador'
      USING ERRCODE = '42501';
  END IF;

  SELECT u.email INTO v_email FROM auth.users u WHERE u.id = v_user;

  IF v_email IS NULL OR lower(btrim(v_email)) <> lower(btrim(v_invite.email)) THEN
    RAISE EXCEPTION 'Este convite foi enviado para outro e-mail'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (v_invite.organization_id, v_user, v_invite.role)
  ON CONFLICT (organization_id, user_id) DO NOTHING;

  UPDATE public.organization_invites
  SET accepted_by = v_user, accepted_at = now()
  WHERE id = v_invite.id;

  RETURN v_invite.organization_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.accept_org_invite(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_org_invite(text) TO authenticated, service_role;

COMMENT ON FUNCTION public.accept_org_invite(text) IS
  'Aceita convite de organizacao. Exige sessao, convite valido e o MESMO e-mail do convite (A-005). Convite sem e-mail (legado) nao e aceito.';
