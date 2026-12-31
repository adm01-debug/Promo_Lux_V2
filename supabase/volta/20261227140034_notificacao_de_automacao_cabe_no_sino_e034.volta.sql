-- Desfazer da E034 (20261227140034): notifications_type_check volta com a lista de tipos original.
-- ATENCAO: com o workflow-engine no ar ja existem linhas do tipo 'automation'; apagar essas linhas
-- seria perder dado. Por isso a volta so recusa se houver linha desse tipo, em vez de apaga-la.
-- O estado anterior da E034 tinha a lista com 'task_due' (medido em producao em 2026-12-31).
\set ON_ERROR_STOP on
BEGIN;
DO $g$
BEGIN
  IF EXISTS (SELECT 1 FROM public.notifications WHERE type = 'automation') THEN
    RAISE EXCEPTION 'desfazer recusado: notifications tem linha do tipo automation; apagar seria perder dado';
  END IF;
END $g$;
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('system', 'signal', 'scrape', 'enrichment', 'discovery', 'task_due'));
COMMIT;
