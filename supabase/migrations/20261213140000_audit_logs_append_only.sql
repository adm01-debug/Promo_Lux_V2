-- ---------------------------------------------------------------------------
-- H10 (auditoria-planejado/02-gaps-enterprise.md): a trilha de auditoria nao
-- era imutavel. Medido em producao 2026-12-13:
--   anon ............ SELECT em public.audit_logs (nenhuma policy para anon)
--   authenticated ... INSERT, SELECT, UPDATE, DELETE
--   triggers ........ nenhum (o unico freio do UPDATE/DELETE era a ausencia de
--                     policy de escrita -- defesa que some no dia em que
--                     alguem cria uma policy nova)
--   linhas .......... 15.886
-- O produto promete trilha "imutavel, retencao 5 anos"; sem trigger nem
-- REVOKE, um erro de SQL reescreve o passado.
--
-- Varredura do codigo (src, supabase/functions, scripts): nenhum caminho faz
-- UPDATE ou DELETE em audit_logs -- so INSERT (sempre por service_role) e as
-- RPCs de leitura/export. O unico DELETE legitimo e `prune_audit_logs` (job
-- `daily-log-retention`, retencao 1.827 dias).
--
-- `anon` nao tem policy nenhuma em audit_logs, entao o SELECT nunca devolvia
-- linha -- era permissao sem uso e sem sentido numa tabela de auditoria.
-- ---------------------------------------------------------------------------

REVOKE ALL ON public.audit_logs FROM anon;
REVOKE UPDATE, DELETE ON public.audit_logs FROM authenticated;
-- No Supabase o role anon herda os grants de PUBLIC; sem este REVOKE o
-- `REVOKE ... FROM anon` acima nao muda nada (o replay da CI pegava a
-- divergencia). Os grants de PUBLIC usados pelo PostgREST/Supabase ficam como
-- estao -- so audit_logs sai.
REVOKE ALL ON public.audit_logs FROM PUBLIC;


-- append-only de verdade: o freio passa a ser do banco, nao da policy.
-- O escape e um GUC de transacao que so `prune_audit_logs` seta.
CREATE OR REPLACE FUNCTION public.audit_logs_append_only()
RETURNS trigger
LANGUAGE plpgsql
SET search_path to 'public', 'pg_temp'
AS $function$
BEGIN
  IF current_setting('lux.audit_logs_purge', true) = 'on' THEN
    RETURN CASE TG_OP WHEN 'DELETE' THEN OLD ELSE NEW END;
  END IF;
  RAISE EXCEPTION 'audit_logs e append-only: % nao e permitido (acao=%, id=%)',
    TG_OP,
    COALESCE(NEW.action, OLD.action),
    COALESCE(NEW.id, OLD.id)
    USING ERRCODE = 'insufficient_privilege',
          HINT = 'Para expurgo por retencao use public.prune_audit_logs().';
END;
$function$;

-- Funcao de gatilho: criada em 2026-12-14, depois do REVOKE em massa da
-- 20261204180000 (gatilho nao exige EXECUTE de quem faz a DML).
-- O REVOKE vem DEPOIS do CREATE: em producao a funcao ja existia quando esta
-- migration rodou, mas no replay do zero (CI) a ordem inversa quebrava com
-- "function public.audit_logs_append_only() does not exist" (42883).
REVOKE EXECUTE ON FUNCTION public.audit_logs_append_only() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS audit_logs_append_only ON public.audit_logs;
CREATE TRIGGER audit_logs_append_only
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.audit_logs_append_only();

-- Mesma assinatura e mesmos grants (CREATE OR REPLACE preserva EXECUTE);
-- agora avisa o trigger que a delecao e expurgo por retencao.
CREATE OR REPLACE FUNCTION public.prune_audit_logs(retention_days integer default 1827)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path to 'public'
AS $function$
DECLARE deleted_count int;
BEGIN
  PERFORM set_config('lux.audit_logs_purge', 'on', true);
  DELETE FROM public.audit_logs WHERE created_at < now() - (retention_days || ' days')::interval;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  PERFORM set_config('lux.audit_logs_purge', 'off', true);
  RETURN deleted_count;
END;
$function$;