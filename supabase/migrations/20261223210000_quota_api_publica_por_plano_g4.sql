-- =============================================================================
-- G4: quota da API publica passa a ser decidida pelo PLANO da organizacao
-- =============================================================================
-- Ate aqui o teto era fixo em 600 req/h (`authenticate_api_key(_key_hash, _limit
-- default 600)`) e `public-api/index.ts` chamava a funcao sem informar plano. Sem
-- plano nao havia como vender pacote maior, nem segurar abuso sem cortar o cliente
-- do plano baixo: todo mundo tinha o mesmo numero.
--
-- O que muda:
--   1. `public.plans` guarda o catalogo (slug, nome, teto por hora, ordem);
--   2. `organizations.plan_id` aponta o plano vigente (default = 'starter', o
--      mesmo teto de 600 req/h de hoje -- nenhum cliente perde capacidade);
--   3. `organizations.api_rate_limit_override` permite um teto negociado a mao,
--      usado quando informado (contrato avulso);
--   4. `public.api_org_quota(_org_id)` devolve o teto efetivo
--      (override > plano > 600) para a edge e para a tela de administracao usar;
--   5. `authenticate_api_key` sem `_limit` (ou com NULL) resolve o teto pelo
--      plano; com numero explicito continua respeitando o valor passado, entao
--      nada que ja chama a funcao com limite quebra.
--
-- Sem tabela de assinatura/pagamento: cobranca (Stripe/Paddle) segue fora do
-- escopo do G4 e fica para o item A5. Aqui o plano e dado operacional, editado
-- pelo dono da organizacao ou pelo service_role.

CREATE TABLE IF NOT EXISTS public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  api_rate_limit_per_hour integer NOT NULL CHECK (api_rate_limit_per_hour > 0),
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.plans IS
  'Catalogo de planos comerciais. Hoje so o teto de API por hora e aplicado.';
COMMENT ON COLUMN public.plans.api_rate_limit_per_hour IS
  'Requisicoes por hora somando todas as chaves da organizacao.';

INSERT INTO public.plans (slug, name, api_rate_limit_per_hour, ordem)
VALUES
  ('starter',    'Starter',    600,   10),
  ('growth',     'Growth',     3000,  20),
  ('business',   'Business',   12000, 30),
  ('enterprise', 'Enterprise', 60000, 40)
ON CONFLICT (slug) DO NOTHING;

REVOKE ALL ON public.plans FROM PUBLIC, anon;
GRANT SELECT ON public.plans TO authenticated;
GRANT ALL ON public.plans TO service_role;

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

-- Qualquer pessoa logada pode LER o catalogo (a tela de plano mostra os tetos).
-- Escrita fica so com service_role: nao ha policy de INSERT/UPDATE/DELETE.
DROP POLICY IF EXISTS "plans_select_authenticated" ON public.plans;
CREATE POLICY "plans_select_authenticated"
ON public.plans FOR SELECT TO authenticated
USING (true);

DROP POLICY IF EXISTS "service_role_full_plans" ON public.plans;
CREATE POLICY "service_role_full_plans"
ON public.plans FOR ALL TO service_role
USING (true) WITH CHECK (true);

DROP TRIGGER IF EXISTS trg_plans_updated_at ON public.plans;
CREATE TRIGGER trg_plans_updated_at
BEFORE UPDATE ON public.plans
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS plan_id uuid REFERENCES public.plans(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS api_rate_limit_override integer
    CHECK (api_rate_limit_override IS NULL OR api_rate_limit_override > 0);

COMMENT ON COLUMN public.organizations.plan_id IS
  'Plano vigente da organizacao (G4). NULL = teto padrao de 600 req/h.';
COMMENT ON COLUMN public.organizations.api_rate_limit_override IS
  'Teto negociado a mao, em req/h. Quando preenchido vence o plano.';

-- Toda organizacao existente entra no Starter (mesmo teto de hoje).
UPDATE public.organizations
   SET plan_id = (SELECT id FROM public.plans WHERE slug = 'starter')
 WHERE plan_id IS NULL;

-- Teto efetivo: override > plano do tenant > 600. Nunca devolve NULL.
CREATE OR REPLACE FUNCTION public.api_org_quota(_org_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT o.api_rate_limit_override FROM public.organizations o WHERE o.id = _org_id),
    (SELECT p.api_rate_limit_per_hour
       FROM public.organizations o
       JOIN public.plans p ON p.id = o.plan_id
      WHERE o.id = _org_id
        AND p.ativo),
    600
  );
$$;

REVOKE EXECUTE ON FUNCTION public.api_org_quota(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.api_org_quota(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.minha_quota_api()
RETURNS TABLE(
  organization_id uuid,
  plan_slug text,
  plan_name text,
  limite_por_hora integer,
  override_aplicado boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT o.id,
         p.slug,
         p.name,
         public.api_org_quota(o.id),
         o.api_rate_limit_override IS NOT NULL
    FROM public.organizations o
    LEFT JOIN public.plans p ON p.id = o.plan_id
   WHERE public.is_org_member(o.id, auth.uid());
$$;

REVOKE EXECUTE ON FUNCTION public.minha_quota_api() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.minha_quota_api() TO authenticated, service_role;

-- authenticate_api_key passa a resolver o teto pelo plano quando _limit vem nulo.
CREATE OR REPLACE FUNCTION public.authenticate_api_key(
  _key_hash TEXT,
  _limit INTEGER DEFAULT NULL
) RETURNS TABLE(
  key_id UUID,
  user_id UUID,
  scopes TEXT[],
  prefix TEXT,
  organization_id UUID,
  allowed BOOLEAN,
  current_count INTEGER,
  reset_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key RECORD;
  v_window TIMESTAMPTZ := date_trunc('hour', now());
  v_org_count INTEGER;
  v_limit INTEGER;
BEGIN
  SELECT k.id, k.user_id, k.scopes, k.prefix, k.organization_id
    INTO v_key
    FROM public.api_keys k
   WHERE k.key_hash = _key_hash
     AND k.active = true
     AND (k.expires_at IS NULL OR k.expires_at > now())
   LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  UPDATE public.api_keys SET last_used_at = now() WHERE id = v_key.id;

  -- Contador por chave: historico/telemetria.
  INSERT INTO public.api_rate_limits (api_key_id, window_start, count)
  VALUES (v_key.id, v_window, 1)
  ON CONFLICT (api_key_id, window_start)
  DO UPDATE SET count = public.api_rate_limits.count + 1, updated_at = now();

  -- Contador que decide liberacao: a conta inteira, somando todas as chaves.
  INSERT INTO public.api_org_rate_limits (organization_id, window_start, count)
  VALUES (v_key.organization_id, v_window, 1)
  ON CONFLICT ON CONSTRAINT api_org_rate_limits_window_key
  DO UPDATE SET count = public.api_org_rate_limits.count + 1, updated_at = now()
  RETURNING count INTO v_org_count;

  v_limit := COALESCE(_limit, public.api_org_quota(v_key.organization_id), 600);

  RETURN QUERY SELECT
    v_key.id,
    v_key.user_id,
    v_key.scopes,
    v_key.prefix,
    v_key.organization_id,
    (v_org_count <= v_limit)::boolean,
    v_org_count,
    (v_window + interval '1 hour');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.authenticate_api_key(TEXT, INTEGER) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.authenticate_api_key(TEXT, INTEGER) TO service_role;

-- Diagnostico: derruba a migration se o teto efetivo divergir do catalogo.
DO $diag$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.plans WHERE ativo;
  IF v_count < 4 THEN
    RAISE EXCEPTION 'G4: catalogo de planos incompleto (% ativos)', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.organizations WHERE plan_id IS NULL;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'G4: % organizacoes sem plano', v_count;
  END IF;

  IF public.api_org_quota('00000000-0000-0000-0000-000000000000') <> 600 THEN
    RAISE EXCEPTION 'G4: quota padrao deveria ser 600';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public' AND p.proname = 'api_org_quota'
       AND pg_get_function_identity_arguments(p.oid) LIKE '%uuid%'
  ) THEN
    RAISE EXCEPTION 'G4: api_org_quota ausente';
  END IF;
END;
$diag$;