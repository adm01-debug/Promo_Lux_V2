-- Etapa 019 (achado G02-3): o segundo fator de administrador era decisao do front.
--
-- A politica require_admin_mfa esta ligada e o front barra quem nao cadastrou o
-- segundo fator. Mas policy nenhuma olhava para o nivel de garantia da sessao
-- (aal): um admin que ja tem MFA cadastrado, entrando so' com a senha, ainda
-- escrevia em feature_flags e nas organizacoes. Quem tivesse a senha do admin
-- desligava a propria exigencia de MFA sem nunca passar pelo segundo fator.
--
-- Regra: escrita de admin exige sessao aal2 quando a politica esta ligada.
-- Desligada a politica, a regra volta a ser so' o papel.

CREATE OR REPLACE FUNCTION public.aal2_quando_mfa_obrigatorio()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT COALESCE(
    (SELECT f.is_enabled FROM public.feature_flags f WHERE f.flag_key = 'require_admin_mfa'),
    false
  ) IS NOT TRUE
  OR COALESCE((auth.jwt() ->> 'aal') = 'aal2', false);
$$;

COMMENT ON FUNCTION public.aal2_quando_mfa_obrigatorio() IS
  'Etapa 019: true quando a politica de MFA de admin esta desligada ou a sessao ja passou pelo segundo fator.';

GRANT EXECUTE ON FUNCTION public.aal2_quando_mfa_obrigatorio() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.aal2_quando_mfa_obrigatorio() FROM anon, PUBLIC;

-- A politica de UPDATE nao pode seguir a flag: se seguisse, o admin em aal1
-- desligava a flag e a propria exigencia caia junto (a brecha que este item
-- fecha). Escrever feature flag e' sempre aal2, ligada ou desligada a politica.
DROP POLICY IF EXISTS "Admins insert feature flags" ON public.feature_flags;
CREATE POLICY "Admins insert feature flags" ON public.feature_flags
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    AND COALESCE((auth.jwt() ->> 'aal') = 'aal2', false)
  );

DROP POLICY IF EXISTS "Admins update feature flags" ON public.feature_flags;
CREATE POLICY "Admins update feature flags" ON public.feature_flags
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    AND COALESCE((auth.jwt() ->> 'aal') = 'aal2', false)
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    AND COALESCE((auth.jwt() ->> 'aal') = 'aal2', false)
  );
