-- Etapas 135 e 137: corrigir argumentos invertidos de has_org_role e criar a RPC de dispensa.
--
-- Causa raiz:
--   1) has_org_role(_org_id uuid, _user_id uuid, _min_role app_role). Cinco chamadas
--      posicionais nas migrations 20260721160317 e 20260721204338 passam (user_id, org_id, role).
--      Resultado: a policy de org_scrape_rate_limits e a de leitura de retry_policy_advisories
--      nunca casam, e apply_retry_advisory / rollback_retry_advisory falham sempre com 'forbidden'.
--   2) A tabela retry_policy_advisories nao aceita UPDATE direto (policy removida de proposito em
--      20260721204338). O painel tentava gravar dismissed_at por supabase.from().update(), que
--      afeta zero linhas sem erro: a recomendacao "dispensada" reaparecia sempre.

-- 1) Policy de rate limit por organizacao, com os argumentos na ordem correta.
DROP POLICY IF EXISTS "Org admins manage rate limits" ON public.org_scrape_rate_limits;
CREATE POLICY "Org admins manage rate limits"
  ON public.org_scrape_rate_limits FOR ALL TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'))
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'admin'));

-- 2) Leitura de recomendacoes por organizacao, com os argumentos na ordem correta.
DROP POLICY IF EXISTS "Advisories select scoped" ON public.retry_policy_advisories;
CREATE POLICY "Advisories select scoped" ON public.retry_policy_advisories
  FOR SELECT TO authenticated
  USING (
    (organization_id IS NULL AND public.has_role(auth.uid(), 'admin'::app_role))
    OR (organization_id IS NOT NULL AND public.has_org_role(organization_id, auth.uid(), 'admin'))
  );

-- 3) Aprovar recomendacao: mesma funcao, apenas com a ordem de argumentos corrigida.
CREATE OR REPLACE FUNCTION public.apply_retry_advisory(_advisory_id uuid)
RETURNS public.org_retry_policies
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  adv public.retry_policy_advisories%ROWTYPE;
  prev public.org_retry_policies%ROWTYPE;
  result public.org_retry_policies%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO adv FROM public.retry_policy_advisories WHERE id = _advisory_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'advisory not found' USING ERRCODE = 'P0002';
  END IF;

  IF adv.applied_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already applied' USING ERRCODE = '55000';
  END IF;
  IF adv.dismissed_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory dismissed' USING ERRCODE = '55000';
  END IF;

  IF adv.organization_id IS NULL THEN
    IF NOT public.has_role(uid, 'admin'::app_role) THEN
      RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
    END IF;
    UPDATE public.retry_policy_advisories
       SET applied_at = now(), applied_by = uid, applied_scope = 'global'
     WHERE id = adv.id;
    RETURN NULL;
  END IF;

  IF NOT public.has_org_role(adv.organization_id, uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO prev FROM public.org_retry_policies WHERE organization_id = adv.organization_id;

  UPDATE public.retry_policy_advisories
     SET applied_at = now(),
         applied_by = uid,
         applied_scope = 'org',
         previous_policy = COALESCE(prev.policy, adv.current_policy)
   WHERE id = adv.id;

  INSERT INTO public.org_retry_policies (organization_id, policy, source_advisory_id, updated_at, updated_by)
  VALUES (adv.organization_id, adv.candidate_policy, adv.id, now(), uid)
  ON CONFLICT (organization_id) DO UPDATE
    SET policy = EXCLUDED.policy,
        source_advisory_id = EXCLUDED.source_advisory_id,
        updated_at = now(),
        updated_by = uid
  RETURNING * INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_retry_advisory(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_retry_advisory(uuid) TO authenticated;

-- 4) Reverter recomendacao: mesma funcao, apenas com a ordem de argumentos corrigida.
CREATE OR REPLACE FUNCTION public.rollback_retry_advisory(_advisory_id uuid)
RETURNS public.org_retry_policies
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  adv public.retry_policy_advisories%ROWTYPE;
  result public.org_retry_policies%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO adv FROM public.retry_policy_advisories WHERE id = _advisory_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'advisory not found' USING ERRCODE = 'P0002';
  END IF;
  IF adv.applied_at IS NULL THEN
    RAISE EXCEPTION 'advisory not applied' USING ERRCODE = '55000';
  END IF;
  IF adv.rolled_back_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already rolled back' USING ERRCODE = '55000';
  END IF;
  IF adv.applied_scope <> 'org' OR adv.organization_id IS NULL THEN
    RAISE EXCEPTION 'only org-scoped advisories can be rolled back' USING ERRCODE = '55000';
  END IF;
  IF NOT public.has_org_role(adv.organization_id, uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF adv.previous_policy IS NULL THEN
    RAISE EXCEPTION 'no previous policy stored' USING ERRCODE = '55000';
  END IF;

  UPDATE public.retry_policy_advisories
     SET rolled_back_at = now(), rolled_back_by = uid
   WHERE id = adv.id;

  INSERT INTO public.org_retry_policies (organization_id, policy, source_advisory_id, updated_at, updated_by)
  VALUES (adv.organization_id, adv.previous_policy, NULL, now(), uid)
  ON CONFLICT (organization_id) DO UPDATE
    SET policy = EXCLUDED.policy,
        source_advisory_id = NULL,
        updated_at = now(),
        updated_by = uid
  RETURNING * INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.rollback_retry_advisory(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rollback_retry_advisory(uuid) TO authenticated;
-- 5) Dispensar recomendacao (etapa 135).
-- O painel gravava dismissed_at com UPDATE direto, que nao tem policy e afetava zero linhas
-- silenciosamente. Mesma autorizacao de apply/rollback: admin da organizacao dona da recomendacao,
-- ou admin da plataforma quando a recomendacao e global.
CREATE OR REPLACE FUNCTION public.dismiss_retry_advisory(_advisory_id uuid)
RETURNS public.retry_policy_advisories
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  adv public.retry_policy_advisories%ROWTYPE;
  result public.retry_policy_advisories%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO adv FROM public.retry_policy_advisories WHERE id = _advisory_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'advisory not found' USING ERRCODE = 'P0002';
  END IF;

  IF adv.dismissed_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already dismissed' USING ERRCODE = '55000';
  END IF;
  IF adv.applied_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already applied' USING ERRCODE = '55000';
  END IF;

  IF adv.organization_id IS NULL THEN
    IF NOT public.has_role(uid, 'admin'::app_role) THEN
      RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
    END IF;
  ELSIF NOT public.has_org_role(adv.organization_id, uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  UPDATE public.retry_policy_advisories
     SET dismissed_at = now()
   WHERE id = adv.id
  RETURNING * INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.dismiss_retry_advisory(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dismiss_retry_advisory(uuid) TO authenticated;