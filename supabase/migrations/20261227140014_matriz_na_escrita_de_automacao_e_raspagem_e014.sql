-- E014 (A-008): escrita de `automation_steps` e `instagram_scrape_queue` passa a
-- obedecer a matriz de permissoes (workflows / scrape_jobs), como ja acontece em
-- `workflows` e `scrape_jobs`. Antes bastava ser membro, inclusive de leitura.
--
-- SELECT nao muda. As funcoes do servidor (service_role) ignoram RLS e seguem
-- gravando; a tela so le estas duas tabelas.
--
-- Rollback: recriar as politicas de escrita com
--   organization_id IN (SELECT organization_id FROM public.organization_members
--                        WHERE user_id = auth.uid())

DROP POLICY IF EXISTS "Users can insert automation steps for their organization" ON public.automation_steps;
DROP POLICY IF EXISTS "Matriz permite inserir automation_steps" ON public.automation_steps;
CREATE POLICY "Matriz permite inserir automation_steps" ON public.automation_steps
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(organization_id, (select auth.uid()), 'workflows', 'create'));

DROP POLICY IF EXISTS "Users can update automation steps for their organization" ON public.automation_steps;
DROP POLICY IF EXISTS "Matriz permite atualizar automation_steps" ON public.automation_steps;
CREATE POLICY "Matriz permite atualizar automation_steps" ON public.automation_steps
  FOR UPDATE TO authenticated
  USING (public.has_permission(organization_id, (select auth.uid()), 'workflows', 'update'))
  WITH CHECK (public.has_permission(organization_id, (select auth.uid()), 'workflows', 'update'));

DROP POLICY IF EXISTS "Users can delete automation steps for their organization" ON public.automation_steps;
DROP POLICY IF EXISTS "Matriz permite apagar automation_steps" ON public.automation_steps;
CREATE POLICY "Matriz permite apagar automation_steps" ON public.automation_steps
  FOR DELETE TO authenticated
  USING (public.has_permission(organization_id, (select auth.uid()), 'workflows', 'delete'));

DROP POLICY IF EXISTS "org members write ig queue" ON public.instagram_scrape_queue;
DROP POLICY IF EXISTS "Matriz permite inserir instagram_scrape_queue" ON public.instagram_scrape_queue;
CREATE POLICY "Matriz permite inserir instagram_scrape_queue" ON public.instagram_scrape_queue
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(organization_id, (select auth.uid()), 'scrape_jobs', 'create'));

DROP POLICY IF EXISTS "org members update ig queue" ON public.instagram_scrape_queue;
DROP POLICY IF EXISTS "Matriz permite atualizar instagram_scrape_queue" ON public.instagram_scrape_queue;
CREATE POLICY "Matriz permite atualizar instagram_scrape_queue" ON public.instagram_scrape_queue
  FOR UPDATE TO authenticated
  USING (public.has_permission(organization_id, (select auth.uid()), 'scrape_jobs', 'update'))
  WITH CHECK (public.has_permission(organization_id, (select auth.uid()), 'scrape_jobs', 'update'));

DROP POLICY IF EXISTS "org members delete ig queue" ON public.instagram_scrape_queue;
DROP POLICY IF EXISTS "Matriz permite apagar instagram_scrape_queue" ON public.instagram_scrape_queue;
CREATE POLICY "Matriz permite apagar instagram_scrape_queue" ON public.instagram_scrape_queue
  FOR DELETE TO authenticated
  USING (public.has_permission(organization_id, (select auth.uid()), 'scrape_jobs', 'delete'));
