-- A-105: o histórico de ações do workspace (convite criado, reenviado,
-- revogado, aceito) vivia só na memória da aba — recarregar apagava e outro
-- admin nunca via. `organization_members` já tem gatilho de auditoria desde
-- antes; `organization_invites` não tinha nenhum, então não havia o que ler.
--
-- Mesmo gatilho canônico das demais tabelas: nome `trg_audit_<tabela>` e
-- `public.log_audit_event_safe()` (20261125160000), que resolve
-- id/organization_id por `to_jsonb` e remove campos de segredo (token, secret,
-- key_hash, password) do payload gravado — o token do convite não entra na
-- trilha. Escrito com DROP + CREATE para ser idempotente e para combinar, sem
-- conflito, com `public.anexar_auditoria('organization_invites')`, que produz
-- exatamente este mesmo objeto.
DROP TRIGGER IF EXISTS trg_audit_organization_invites ON public.organization_invites;
CREATE TRIGGER trg_audit_organization_invites
AFTER INSERT OR UPDATE OR DELETE ON public.organization_invites
FOR EACH ROW EXECUTE FUNCTION public.log_audit_event_safe();
