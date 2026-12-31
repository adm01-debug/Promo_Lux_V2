-- Desfazer da E177 (20261227140700): a funcao registrar_exportacao(uuid, text, integer)
-- sai. Ela so existia desde a E177 e nada mais depende dela. As linhas ja gravadas em
-- audit_logs FICAM (audit_logs so aceita inclusao; nada e apagado).
\set ON_ERROR_STOP on
BEGIN;
DROP FUNCTION IF EXISTS public.registrar_exportacao(uuid, text, integer);
COMMIT;
