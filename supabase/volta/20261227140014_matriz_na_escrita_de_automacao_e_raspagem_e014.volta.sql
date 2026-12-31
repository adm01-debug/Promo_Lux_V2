-- Desfazer da E014 (20261227140014): as politicas de escrita de automation_steps e
-- instagram_scrape_queue voltam a ser "membro da empresa" (o estado anterior, lido das
-- migrations 20260723105701, 20260523172609 e 20261124060000). SELECT nao muda.
\set ON_ERROR_STOP on
BEGIN;

DROP POLICY IF EXISTS "Matriz permite inserir automation_steps" ON public.automation_steps;
DROP POLICY IF EXISTS "Matriz permite atualizar automation_steps" ON public.automation_steps;
DROP POLICY IF EXISTS "Matriz permite apagar automation_steps" ON public.automation_steps;
DROP POLICY IF EXISTS "Users can insert automation steps for their organization" ON public.automation_steps;
CREATE POLICY "Users can insert automation steps for their organization" ON public.automation_steps
  FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_members.organization_id
                                   FROM public.organization_members
                                  WHERE organization_members.user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Users can update automation steps for their organization" ON public.automation_steps;
CREATE POLICY "Users can update automation steps for their organization" ON public.automation_steps
  FOR UPDATE TO authenticated
  USING (organization_id IN (SELECT organization_members.organization_id
                               FROM public.organization_members
                              WHERE organization_members.user_id = (SELECT auth.uid())))
  WITH CHECK (organization_id IN (SELECT organization_members.organization_id
                                    FROM public.organization_members
                                   WHERE organization_members.user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Users can delete automation steps for their organization" ON public.automation_steps;
CREATE POLICY "Users can delete automation steps for their organization" ON public.automation_steps
  FOR DELETE TO public
  USING (organization_id IN (SELECT organization_members.organization_id
                               FROM public.organization_members
                              WHERE organization_members.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Matriz permite inserir instagram_scrape_queue" ON public.instagram_scrape_queue;
DROP POLICY IF EXISTS "Matriz permite atualizar instagram_scrape_queue" ON public.instagram_scrape_queue;
DROP POLICY IF EXISTS "Matriz permite apagar instagram_scrape_queue" ON public.instagram_scrape_queue;
DROP POLICY IF EXISTS "org members write ig queue" ON public.instagram_scrape_queue;
CREATE POLICY "org members write ig queue" ON public.instagram_scrape_queue
  FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "org members update ig queue" ON public.instagram_scrape_queue;
CREATE POLICY "org members update ig queue" ON public.instagram_scrape_queue
  FOR UPDATE TO authenticated
  USING (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "org members delete ig queue" ON public.instagram_scrape_queue;
CREATE POLICY "org members delete ig queue" ON public.instagram_scrape_queue
  FOR DELETE TO authenticated
  USING (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = (SELECT auth.uid())));

COMMIT;
