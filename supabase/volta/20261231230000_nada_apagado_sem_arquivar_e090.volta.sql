-- Desfazer da E090 (20261231230000): remove as colunas de arquivamento.
-- Antes de rodar, confirme que a edge `prune-job-exports` ja voltou a versao
-- anterior; sem isso ela falha ao gravar `arquivado_em`.
--
-- RECUSA se ja houver arquivo registrado (arquivado_em, arquivo_bytes ou
-- arquivo_objeto preenchidos em alguma linha de job_exports): tirar as colunas
-- apagaria a prova de que o CSV existe no bucket frio. Nada de dado e apagado
-- aqui; so se remove a estrutura quando ninguem a usou ainda.
\set ON_ERROR_STOP on
BEGIN;

DO $g$
BEGIN
  IF to_regclass('public.job_exports') IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.job_exports
      WHERE arquivado_em IS NOT NULL
         OR arquivo_bytes IS NOT NULL
         OR arquivo_objeto IS NOT NULL
    ) THEN
      RAISE EXCEPTION 'desfazer recusado: job_exports ja tem arquivo registrado (arquivado_em/arquivo_bytes/arquivo_objeto)';
    END IF;
  END IF;
END
$g$;

drop index if exists public.idx_job_exports_arquivado;
alter table public.job_exports
  drop column if exists arquivo_objeto,
  drop column if exists arquivo_bytes,
  drop column if exists arquivado_em;
-- O bucket frio NAO e apagado por este desfazer: ele pode ja ter arquivos, e
-- apagar bucket com conteudo e perda de dado. Para remove-lo a mao, so depois
-- de conferir que esta vazio:
--   select id, count(*) from storage.objects where bucket_id = 'job-exports-arquivo' group by id;

COMMIT;
