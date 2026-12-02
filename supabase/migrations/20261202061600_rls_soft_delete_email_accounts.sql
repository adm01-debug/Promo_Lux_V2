-- =========================================================================
-- ETAPA 130 (G20-4, G1-1) -- 7 de 9: public.email_accounts esconde excluidos.
--
-- Antes: a politica "View own or shared email accounts" liberava a linha sem olhar `deleted_at`, e o
-- filtro de excluidos existia so no wrapper do navegador
-- (`src/integrations/supabase/withOrg.ts:395-398`). Consequencia: registro na
-- lixeira reaparecia em qualquer consulta que nao passasse pelo wrapper
-- (edge function com JWT de usuario, API externa, embed do PostgREST) e
-- tambem quando o wrapper falhava por falta de organizacao ativa (G1-1).
--
-- Depois: a leitura normal nunca entrega excluido. A lixeira passa pelas
-- funcoes de administrador criadas em `20261202060900_lixeira_acesso_admin.sql`
-- (uma segunda politica permissiva nao serviria: politicas permissivas se
-- somam com OR e o excluido voltaria para a listagem do administrador).
--
-- Afeta: Contas de e-mail conectadas; o disparo de campanha usa service_role e nao e afetado.
--
-- `DROP POLICY IF EXISTS` + `CREATE POLICY` (nao guarda por nome de policy --
-- regra 6 de scripts/check-migrations.sh) e idempotente.
-- =========================================================================

DROP POLICY IF EXISTS "View own or shared email accounts" ON public.email_accounts;

CREATE POLICY "View own or shared email accounts"
  ON public.email_accounts
  FOR SELECT
  TO authenticated
  USING (
    (((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND is_org_member(organization_id, auth.uid())))
    AND deleted_at IS NULL
  );

-- Reverter: recriar a politica sem `AND deleted_at IS NULL`.
