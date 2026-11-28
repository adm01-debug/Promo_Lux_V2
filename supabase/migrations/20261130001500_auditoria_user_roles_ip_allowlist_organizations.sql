-- Etapa 133 (G20-5): as tabelas de permissao que ainda estavam fora da trilha.
--
-- Medido no repositorio: api_keys e role_permissions ja receberam o gatilho em
-- 20261125160000_auditoria_tabelas_criticas.sql — os dois casos que o plano
-- citava por nome ja estavam resolvidos, e nao sao redeclarados aqui para nao
-- duplicar gatilho (o guard scripts/sql/check-audit-triggers.sql falha quando a
-- tabela tem mais de um gatilho de auditoria).
--
-- Faltavam de fato:
--   user_roles     -> quem se promoveu (ou foi promovido) a administrador
--   ip_allowlist   -> quem abriu a rede da organizacao para um IP novo
--   organizations  -> quem trocou o dono da organizacao
--
-- Usa log_audit_event_safe(), nao log_audit_event(): aquela resolve o ator por
-- NEW.user_id/OLD.user_id e role_permissions/organizations nao tem essa coluna —
-- provado em producao em 20261125160000 (ERROR 42703: record "old" has no field
-- "user_id"). A versao segura le os campos via to_jsonb e ainda remove segredos.

create or replace trigger trg_audit_user_roles
  after insert or update or delete on public.user_roles
  for each row execute function public.log_audit_event_safe();

create or replace trigger trg_audit_ip_allowlist
  after insert or update or delete on public.ip_allowlist
  for each row execute function public.log_audit_event_safe();

create or replace trigger trg_audit_organizations
  after insert or update or delete on public.organizations
  for each row execute function public.log_audit_event_safe();