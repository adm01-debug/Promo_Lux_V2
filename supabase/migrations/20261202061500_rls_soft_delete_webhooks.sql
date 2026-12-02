-- =========================================================================
-- ETAPA 130 (G20-4, G1-1) -- 6 de 9: public.webhooks esconde excluidos.
--
-- Antes: a politica "Admins view webhooks" liberava a linha sem olhar `deleted_at`, e o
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
-- Afeta: Tela de integracoes: webhook removido nao volta a listagem.
--
-- `DROP POLICY IF EXISTS` + `CREATE POLICY` (nao guarda por nome de policy --
-- regra 6 de scripts/check-migrations.sh) e idempotente.
-- =========================================================================

DROP POLICY IF EXISTS "Admins view webhooks" ON public.webhooks;

CREATE POLICY "Admins view webhooks"
  ON public.webhooks
  FOR SELECT
  TO authenticated
  USING (
    has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND deleted_at IS NULL
  );

-- Reverter: recriar a politica sem `AND deleted_at IS NULL`.
