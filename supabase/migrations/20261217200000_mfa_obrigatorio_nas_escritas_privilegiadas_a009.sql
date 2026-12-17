-- =============================================================================
-- A-009 — segundo fator do admin valendo no servidor, não só na tela
-- =============================================================================
-- Achado (auditoria 12, A-009): "Segundo fator do admin vale quase só na tela.
-- Só a alteração de configurações (feature flags) exige segundo fator no banco.
-- Mexer em empresa, membros, convites e dados de clientes pela API direta
-- continua exigindo só a senha."
--
-- Medido: a etapa 019 (20261205210500) criou `aal2_quando_mfa_obrigatorio()` e
-- colocou `aal2` em DUAS policies de `feature_flags`. O snapshot de produção
-- mostra a função sem nenhuma policy chamando — ou seja, quem tem a senha do
-- admin ainda convida gente, troca papel de membro, cria chave de API, mexe na
-- lista de IPs e renomeia a organização sem nunca passar pelo segundo fator.
--
-- Esta migration estende a exigência às escritas privilegiadas:
--   api_keys, ip_allowlist, organization_invites, organization_members,
--   organizations.
--
-- Como a função se comporta (não é trava cega):
--   * política `require_admin_mfa` desligada  -> devolve true, nada muda;
--   * política ligada e sessão já em aal2      -> true, admin trabalha normal;
--   * política ligada e sessão em aal1         -> false, a escrita é recusada.
-- Logo, ligar o segundo fator deixa de ser enfeite de tela.
--
-- O que NÃO ganhou a exigência, de propósito:
--   * criar a própria organização (`Authenticated users can create
--     organizations`) — não é ação privilegiada sobre dado de terceiro;
--   * sair da própria organização (o ramo `user_id = auth.uid()` do DELETE de
--     `organization_members`) — exigir MFA para alguém sair seria prender a
--     pessoa na organização;
--   * políticas de `service_role` — servidor não tem segundo fator;
--   * dado de negócio do dia a dia (empresas, negócios, campanhas), que é
--     escrita de vendedor, não de administrador.
--
-- ⚠️ Merge em `main` aplica em produção pelo Supabase Branching. Com a política
-- `require_admin_mfa` LIGADA, admin que entrar só com senha passa a receber
-- recusa nessas escritas até cumprir o segundo fator. Decisão do dono.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- api_keys — chave de API contorna a interface inteira
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins insert api_keys" ON public.api_keys;
CREATE POLICY "Admins insert api_keys" ON public.api_keys
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  );

DROP POLICY IF EXISTS "Admins update api_keys" ON public.api_keys;
CREATE POLICY "Admins update api_keys" ON public.api_keys
  FOR UPDATE TO authenticated
  USING (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  )
  WITH CHECK (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  );

DROP POLICY IF EXISTS "Admins delete api_keys" ON public.api_keys;
CREATE POLICY "Admins delete api_keys" ON public.api_keys
  FOR DELETE TO authenticated
  USING (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  );

-- ---------------------------------------------------------------------------
-- ip_allowlist — mexer aqui abre ou fecha o acesso da organização inteira
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins manage ip allowlist" ON public.ip_allowlist;
CREATE POLICY "Admins manage ip allowlist" ON public.ip_allowlist
  FOR ALL TO authenticated
  USING (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  )
  WITH CHECK (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  );

-- ---------------------------------------------------------------------------
-- organization_invites — convite é acesso novo para gente de fora
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can create invites" ON public.organization_invites;
CREATE POLICY "Admins can create invites" ON public.organization_invites
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND created_by = auth.uid()
    AND public.aal2_quando_mfa_obrigatorio()
  );

DROP POLICY IF EXISTS "Admins can revoke invites" ON public.organization_invites;
CREATE POLICY "Admins can revoke invites" ON public.organization_invites
  FOR UPDATE TO authenticated
  USING (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  )
  WITH CHECK (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  );

DROP POLICY IF EXISTS "Admins can delete invites" ON public.organization_invites;
CREATE POLICY "Admins can delete invites" ON public.organization_invites
  FOR DELETE TO authenticated
  USING (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  );

-- ---------------------------------------------------------------------------
-- organization_members — papel de membro é quem pode o quê
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can add members" ON public.organization_members;
CREATE POLICY "Admins can add members" ON public.organization_members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  );

DROP POLICY IF EXISTS "Admins can update members" ON public.organization_members;
CREATE POLICY "Admins can update members" ON public.organization_members
  FOR UPDATE TO authenticated
  USING (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  )
  WITH CHECK (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  );

-- Sair da própria organização continua sem exigir segundo fator: o ramo
-- `user_id = auth.uid()` fica fora da trava de propósito.
DROP POLICY IF EXISTS "Admins can remove members or self leave" ON public.organization_members;
CREATE POLICY "Admins can remove members or self leave" ON public.organization_members
  FOR DELETE TO authenticated
  USING (
    (
      public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
      AND public.aal2_quando_mfa_obrigatorio()
    )
    OR user_id = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- organizations — renomear a empresa e apagar a organização
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can update organizations" ON public.organizations;
CREATE POLICY "Admins can update organizations" ON public.organizations
  FOR UPDATE TO authenticated
  USING (
    public.has_org_role(id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  )
  WITH CHECK (
    public.has_org_role(id, auth.uid(), 'admin'::public.app_role)
    AND public.aal2_quando_mfa_obrigatorio()
  );

DROP POLICY IF EXISTS "Owner can delete organization" ON public.organizations;
CREATE POLICY "Owner can delete organization" ON public.organizations
  FOR DELETE TO authenticated
  USING (
    owner_id = auth.uid()
    AND public.aal2_quando_mfa_obrigatorio()
  );

COMMENT ON FUNCTION public.aal2_quando_mfa_obrigatorio() IS
  'Etapa 019 / A-009: true quando a politica de MFA de admin esta desligada ou a sessao ja passou pelo segundo fator. Chamada pelas policies de escrita privilegiada: feature_flags, api_keys, ip_allowlist, organization_invites, organization_members e organizations.';
