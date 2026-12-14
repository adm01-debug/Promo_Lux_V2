-- ---------------------------------------------------------------------------
-- Auditoria tolera organizacao inexistente (achado ao aplicar 20261213130000
-- em producao, 2026-12-14).
-- ---------------------------------------------------------------------------
-- `20261213130000_membros_e_profiles_sem_usuario_fantasma` apaga 6 linhas de
-- `organization_members` que apontam para uma organizacao ja removida. Ao
-- apagar, o trigger de auditoria da tabela chama `log_audit_event()`, que grava
-- em `audit_logs` o `organization_id` lido da linha apagada -- e esse valor nao
-- existe mais em `organizations`. Resultado em producao:
--
--   ERROR 23503: insert or update on table "audit_logs" violates foreign key
--   constraint "audit_logs_organization_id_fkey"
--
-- A migration aborta e as 11 migrations do trem ficam pendentes. O replay em
-- banco limpo da CI nao reproduz o caso porque la nao existe dado orfao: o
-- defeito e de dado real, nao de sintaxe.
--
-- A trilha de auditoria nao pode perder o registro por causa disso: o evento
-- aconteceu, so a organizacao nao existe mais. O trigger abaixo anula o vinculo
-- nesse caso em vez de recusar o INSERT, o que cobre as duas funcoes de
-- auditoria do banco (`log_audit_event` e `log_audit_event_safe`) e qualquer
-- escritor futuro, sem alterar a logica de nenhuma delas.
--
-- `audit_logs_append_only` (20261213140000) e BEFORE UPDATE OR DELETE, entao
-- convive com este BEFORE INSERT.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.audit_logs_org_existente()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path to 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.organization_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = NEW.organization_id) THEN
    NEW.organization_id := NULL;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS audit_logs_org_existente ON public.audit_logs;
CREATE TRIGGER audit_logs_org_existente
  BEFORE INSERT ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.audit_logs_org_existente();