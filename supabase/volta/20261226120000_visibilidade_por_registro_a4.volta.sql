-- Desfaz supabase/migrations/20261226120000_visibilidade_por_registro_a4.sql
-- (E106/D16-A: negocio herda a visibilidade da empresa).
--
-- A migration cria public.deal_visivel e troca 4 politicas de SELECT para
-- usa-la. A volta restaura as 4 politicas originais e derruba a funcao,
-- capturado da estrutura real pelo conferir-entrega.py (rascunho: SIM).
--
-- Ordem proposital: politicas primeiro, DROP FUNCTION por ultimo -- derrubar
-- a funcao antes deixaria as politicas apontando para objeto inexistente.
\set ON_ERROR_STOP on
BEGIN;
DROP POLICY IF EXISTS "Members view deal_activities" ON public."deal_activities";
CREATE POLICY "Members view deal_activities" ON public.deal_activities AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id, auth.uid()));
DROP POLICY IF EXISTS "Members view deal_predictions" ON public."deal_predictions";
CREATE POLICY "Members view deal_predictions" ON public.deal_predictions AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id, auth.uid()));
DROP POLICY IF EXISTS "Members view deal_tasks" ON public."deal_tasks";
CREATE POLICY "Members view deal_tasks" ON public.deal_tasks AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id, auth.uid()));
DROP POLICY IF EXISTS "Members view deals" ON public."deals";
CREATE POLICY "Members view deals" ON public.deals AS PERMISSIVE FOR SELECT TO authenticated USING ((is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL)));
DROP FUNCTION IF EXISTS deal_visivel(uuid,uuid,uuid);
COMMIT;
