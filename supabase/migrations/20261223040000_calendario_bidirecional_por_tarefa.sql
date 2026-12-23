-- Gap G8 / R3.6: a tarefa do deal ia para o Google Calendar / Outlook apenas
-- como arquivo .ics baixado na mao (src/lib/ical.ts). O arquivo e de mao unica:
-- mudar a tarefa depois nao mexe no evento criado la, e o evento nao volta.
--
-- Esta migration guarda o vinculo evento <-> tarefa. Uma linha por tarefa por
-- conta de e-mail conectada: `email_accounts` ja tem token e refresh do
-- Google/Microsoft com escopos de e-mail, e o calendario usa a mesma conta.
--
-- `evento_id` e o id do evento no provedor. `versao_enviada` guarda o hash do
-- que foi empurrado; a varredura so empurra de novo quando o hash muda, e so
-- aceita a alteracao que veio de la quando ela ainda nao foi aplicada aqui --
-- e o que impede o ping-pong de sobrescrita.

CREATE TABLE IF NOT EXISTS public.deal_task_calendar_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  task_id uuid NOT NULL REFERENCES public.deal_tasks(id) ON DELETE CASCADE,
  email_account_id uuid NOT NULL REFERENCES public.email_accounts(id) ON DELETE CASCADE,
  evento_id text NOT NULL,
  versao_enviada text,
  versao_recebida text,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT deal_task_calendar_links_unico UNIQUE (task_id, email_account_id)
);
CREATE INDEX IF NOT EXISTS idx_dtc_links_org ON public.deal_task_calendar_links(organization_id);
CREATE INDEX IF NOT EXISTS idx_dtc_links_conta ON public.deal_task_calendar_links(email_account_id);

-- Um evento na conta so pode estar ligado a uma tarefa; senao o pull de um
-- evento alterado nao sabe em qual tarefa escrever.
CREATE UNIQUE INDEX IF NOT EXISTS ux_dtc_links_evento
  ON public.deal_task_calendar_links(email_account_id, evento_id);

DROP TRIGGER IF EXISTS trg_dtc_links_updated ON public.deal_task_calendar_links;
CREATE TRIGGER trg_dtc_links_updated BEFORE UPDATE ON public.deal_task_calendar_links
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.deal_task_calendar_links ENABLE ROW LEVEL SECURITY;

-- Nenhuma das quatro policies originais cobre a service role com `TO
-- authenticated`, por isso o `TO service_role` abaixo e necessario: a edge
-- grava com a chave de servico.
DROP POLICY IF EXISTS "Members view task calendar links" ON public.deal_task_calendar_links;
DROP POLICY IF EXISTS "SDR+ insert task calendar links" ON public.deal_task_calendar_links;
DROP POLICY IF EXISTS "SDR+ update task calendar links" ON public.deal_task_calendar_links;
DROP POLICY IF EXISTS "Admins delete task calendar links" ON public.deal_task_calendar_links;

CREATE POLICY "Members view task calendar links" ON public.deal_task_calendar_links
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));
CREATE POLICY "SDR+ insert task calendar links" ON public.deal_task_calendar_links
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'sdr'));
CREATE POLICY "SDR+ update task calendar links" ON public.deal_task_calendar_links
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'sdr'))
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'sdr'));
CREATE POLICY "Admins delete task calendar links" ON public.deal_task_calendar_links
  FOR DELETE TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'));

-- A edge le a tarefa inteira da organizacao com a service role.
DROP POLICY IF EXISTS "Service task calendar links" ON public.deal_task_calendar_links;
CREATE POLICY "Service task calendar links" ON public.deal_task_calendar_links
  FOR ALL TO service_role USING (true) WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.deal_task_calendar_links TO authenticated;
GRANT ALL ON public.deal_task_calendar_links TO service_role;

-- Vinculo por organizacao na tarefa: sem isso a varredura varreria (e
-- escreveria) tarefa de todo mundo de uma vez.
CREATE INDEX IF NOT EXISTS idx_deal_tasks_org_due
  ON public.deal_tasks(organization_id, due_at)
  WHERE due_at IS NOT NULL AND completed = false;

COMMENT ON TABLE public.deal_task_calendar_links IS
  'Vinculo bidirecional entre deal_tasks e o evento no Google Calendar / Outlook. versao_enviada/versao_recebida sao hashes do conteudo empurrado e do conteudo lido, usados para nao sobrescrever dos dois lados ao mesmo tempo.';
