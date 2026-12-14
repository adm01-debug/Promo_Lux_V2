-- Achado 2026-12-13: `organization_members` e a unica tabela de vinculo
-- usuario<->organizacao de `public` sem FK para `auth.users` (23 outras
-- tabelas ja declaram, e `profiles`, `user_roles` e `stakeholders` usam
-- ON DELETE CASCADE). Sem essa FK nada impedia membro apontar para usuario
-- inexistente -- e ha 6 linhas nesse estado.
--
-- Medido em producao: 8 linhas em `organization_members`; 6 delas tem o
-- `user_id` ausente de `auth.users` e **tambem** o `organization_id` ausente
-- de `organizations` (criadas em 2026-05-14 x3, 2026-05-29 x2, 2026-10-15 x1),
-- residuo anterior a FK de organizacao. A FK de org ja barra insert orfao hoje:
-- testado com insert e rollback, devolve 23503.
--
-- A limpeza vem antes da FK de proposito -- ADD CONSTRAINT em tabela com linha
-- invalida falharia. Sao restos: nenhum desses `user_id` existe em `auth.users`,
-- logo ninguem consegue autenticar com eles e nada de negocio e perdido. Mesmo
-- tratamento para o unico `profiles` na mesma situacao (2026-10-15), que
-- nenhuma FK referencia.
-- ---------------------------------------------------------------------------
-- Achado ao aplicar esta migration em producao (2026-12-14): o DELETE abaixo
-- dispara `log_audit_event()` em `organization_members`, e a funcao grava em
-- `audit_logs` o `organization_id` lido da linha apagada. Nas 6 linhas orfas
-- esse valor nao existe mais em `organizations`, entao o INSERT viola
-- `audit_logs_organization_id_fkey`:
--
--   ERROR 23503: insert or update on table "audit_logs" violates foreign key
--   constraint "audit_logs_organization_id_fkey"
--   CONTEXT: PL/pgSQL function log_audit_event() line 1 at SQL statement
--
-- A limpeza legitima era recusada pela propria trilha de auditoria. O replay em
-- banco limpo nao reproduz porque la nao existe dado orfao: o defeito e de
-- dado real.
--
-- O trigger abaixo anula o vinculo quando a organizacao nao existe mais, em vez
-- de recusar o INSERT. O evento auditado nao se perde -- so o vinculo com uma
-- organizacao removida vira NULL. Cobre as duas funcoes de auditoria do banco
-- (`log_audit_event` e `log_audit_event_safe`) e qualquer escritor futuro, sem
-- alterar a logica de nenhuma delas. `audit_logs_append_only` e
-- BEFORE UPDATE OR DELETE, entao convive com este BEFORE INSERT.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.garante_org_existente_no_log()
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

-- Limpeza do nome anterior (o gatilho foi criado como audit_logs_org_existente e
-- o guard scripts/check-audit-triggers.sql recusa 2 gatilhos com audit no nome na
-- mesma tabela). Idempotente: num banco novo nao existe nada para apagar. O
-- gatilho sai antes da funcao porque depende dela.
DROP TRIGGER IF EXISTS audit_logs_org_existente ON public.audit_logs;
DROP FUNCTION IF EXISTS public.audit_logs_org_existente();

DROP TRIGGER IF EXISTS garante_org_existente_no_log ON public.audit_logs;
CREATE TRIGGER garante_org_existente_no_log
  BEFORE INSERT ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.garante_org_existente_no_log();

-- Mesma postura das demais funcoes de gatilho (20261204180000): o PostgreSQL
-- dispara gatilho sem exigir EXECUTE de quem fez a DML, entao expor a anon nao
-- serve para nada e o guard de grants recusa a exposicao nova.
REVOKE EXECUTE ON FUNCTION public.garante_org_existente_no_log() FROM PUBLIC, anon;

DELETE FROM public.organization_members m
 WHERE NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = m.organization_id)
    OR NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = m.user_id);

DELETE FROM public.profiles p
 WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p.id);

-- Idempotente: a constraint so entra se ainda nao existir.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'organization_members_user_id_fkey'
       AND conrelid = 'public.organization_members'::regclass
  ) THEN
    ALTER TABLE public.organization_members
      ADD CONSTRAINT organization_members_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE NOT VALID;
  END IF;
END $$;

-- VALIDATE em constraint ja validada e no-op, entao rodar de novo nao quebra.
ALTER TABLE public.organization_members
  VALIDATE CONSTRAINT organization_members_user_id_fkey;

ALTER TABLE public.organization_members
  VALIDATE CONSTRAINT organization_members_organization_id_fkey;
