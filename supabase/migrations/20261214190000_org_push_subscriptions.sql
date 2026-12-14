-- ─────────────────────────────────────────────────────────────────────────────
-- PWA sem notificacao: o app e instalavel, mas nada chega no celular/desktop
-- quando um deal muda ou uma campanha termina (G11 da auditoria de gaps:
-- `public/sw.js` nao trata `push` nem `notificationclick`).
--
-- A tabela guarda a assinatura Web Push (endpoint + chaves p256dh/auth) de cada
-- navegador por usuario. O envio fica numa edge function agendada; aqui fica o
-- estado e a regra de acesso.
--
-- Regras:
--   * cada usuario le, cria e apaga apenas as proprias assinaturas — endpoint
--     de push e credencial de entrega, admin nao precisa (nem deve) ver;
--   * o `endpoint` e unico na tabela: o mesmo navegador reassinando atualiza a
--     linha em vez de acumular.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user
  ON public.push_subscriptions (user_id);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_org
  ON public.push_subscriptions (organization_id);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
REVOKE ALL ON public.push_subscriptions FROM anon, PUBLIC;

DROP POLICY IF EXISTS "push_subscriptions_select_own" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_select_own"
  ON public.push_subscriptions FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.is_org_member(organization_id, auth.uid()));

DROP POLICY IF EXISTS "push_subscriptions_insert_own" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_insert_own"
  ON public.push_subscriptions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_org_member(organization_id, auth.uid()));

DROP POLICY IF EXISTS "push_subscriptions_update_own" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_update_own"
  ON public.push_subscriptions FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND public.is_org_member(organization_id, auth.uid()));

DROP POLICY IF EXISTS "push_subscriptions_delete_own" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_delete_own"
  ON public.push_subscriptions FOR DELETE TO authenticated
  USING (user_id = auth.uid());

COMMENT ON TABLE public.push_subscriptions IS
  'Assinaturas Web Push (PWA) por navegador e usuario. Escrita so pelo proprio dono da assinatura; envio pela edge push-send com service_role.';
