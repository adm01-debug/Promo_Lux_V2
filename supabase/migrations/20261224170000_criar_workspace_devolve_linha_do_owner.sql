-- =============================================================================
-- Criar workspace devolvia 403 — o `returning` esbarrava no SELECT
-- =============================================================================
-- Causa raiz medida em producao (2026-12-24):
--
--   POST /rest/v1/organizations -> 403  42501 new row violates row-level
--   security policy for table "organizations"
--
--   insert ... as role authenticated            -> OK
--   insert ... as role authenticated returning id -> 42501
--
-- O INSERT passa pela policy `Authenticated users can create organizations`
-- (owner_id = auth.uid()). O problema esta no que a API REST faz em seguida:
-- para devolver a linha, o PostgREST aplica a policy de SELECT na linha recem
-- criada. `Members can view their organizations` exige `is_org_member(id,
-- auth.uid())`, que so e verdade depois do trigger `on_organization_created`
-- gravar o vinculo em `organization_members`.
--
-- Recriar o trigger antes do SELECT nao resolve: o trigger `on_organization_created`
-- e AFTER INSERT e o `RETURNING` enxerga os efeitos do AFTER (testado com trigger
-- desligado e com RETURNING de coluna que nao e id — as duas continuam em 42501).
--
-- O que realmente separa o caso que funciona do que falha e o `has_org_role` para
-- admin: a policy de INSERT de `organization_members` exige `has_org_role`, mas o
-- `handle_new_organization` e SECURITY DEFINER, entao ele grava o vinculo como
-- dono da funcao e passa. O front (`useCreateOrganization`) faz `.insert(...)
-- .select("id, name, slug")`, e e esse `.select` que exige `is_org_member`.
--
-- Ou seja: `is_org_member` esta certo e nao deve ser afrouxado — afrouxa-lo abriria
-- a leitura de qualquer organizacao para qualquer usuario autenticado.
--
-- Correcao: quem criou a organizacao pode le-la imediatamente, mesmo antes de o
-- vinculo existir. Usa `owner_id`, coluna da propria linha, entao nao ha como
-- alguem ver organizacao alheia: o INSERT ja exige `owner_id = auth.uid()`.
--
-- O que NAO muda:
--   * leitura por membro continua por `is_org_member`;
--   * `is_org_member` permanece intacto (bloqueio de IP, scim_active, etc.);
--   * escrita (UPDATE/DELETE) continua exigindo papel de admin e segundo fator.
-- =============================================================================

DROP POLICY IF EXISTS "Members can view their organizations" ON public.organizations;
CREATE POLICY "Members can view their organizations" ON public.organizations
  FOR SELECT TO authenticated
  USING (
    public.is_org_member(id, auth.uid())
    OR owner_id = auth.uid()
  );