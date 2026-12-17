-- =============================================================================
-- A-003 — relatório agendado deixa de poder apontar para outra empresa
-- =============================================================================
-- Achado: as policies de escrita de `scheduled_reports` conferiam só
-- `user_id = auth.uid()`. A coluna `organization_id` ia no corpo da requisição
-- sem ninguém olhar, então qualquer usuário autenticado podia gravar, por
-- chamada direta à API, um agendamento apontando para a organização de outro
-- cliente. `send-scheduled-reports` roda com service_role e usa a organização
-- da própria linha para somar os números (`index.ts:91` `r.organization_id!`,
-- com o comentário "a UNICA coisa que separa os numeros de um cliente dos de
-- outro"), e manda o resultado para os destinatários escolhidos por quem
-- gravou — pela caixa de e-mail daquela organização.
--
-- Pela interface o furo não aparecia: `withOrg`/ORG_SCOPED_TABLES preenche a
-- organização ativa. O furo era a API direta.
--
-- Correção: escrever exige ser membro da organização indicada.
--   * INSERT: `user_id = auth.uid()` E membro de `organization_id`;
--   * UPDATE: o mesmo no WITH CHECK. No USING, linha de legado com
--     `organization_id` nulo continua editável pelo dono — é o que permite
--     consertá-la; o WITH CHECK garante que ela só sai com organização válida.
--
-- Leitura continua como estava (`user_id = auth.uid()`): o agendamento é de
-- quem o criou. O envio já ignorava linha sem organização (`index.ts:329-331`)
-- e já exige conta de e-mail da mesma organização (`:337-339`).
--
-- ⚠️ Merge em `main` aplica em produção pelo Supabase Branching. Decisão do dono.
-- =============================================================================

DROP POLICY IF EXISTS "Users insert own scheduled_reports" ON public.scheduled_reports;
DROP POLICY IF EXISTS "Usuario agenda relatorio da propria organizacao" ON public.scheduled_reports;
CREATE POLICY "Usuario agenda relatorio da propria organizacao" ON public.scheduled_reports
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_org_member(organization_id, auth.uid())
  );

DROP POLICY IF EXISTS "Users update own scheduled_reports" ON public.scheduled_reports;
DROP POLICY IF EXISTS "Usuario edita relatorio da propria organizacao" ON public.scheduled_reports;
CREATE POLICY "Usuario edita relatorio da propria organizacao" ON public.scheduled_reports
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    AND (
      organization_id IS NULL
      OR public.is_org_member(organization_id, auth.uid())
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_org_member(organization_id, auth.uid())
  );

COMMENT ON TABLE public.scheduled_reports IS
  'Relatorios agendados por usuario. Escrita exige ser membro da organizacao indicada (A-003): o envio roda com service_role e usa organization_id desta linha para somar os numeros.';
