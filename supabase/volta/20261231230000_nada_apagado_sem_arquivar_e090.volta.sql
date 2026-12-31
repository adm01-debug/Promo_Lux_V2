-- Desfazer da E090 (20261231230000): remove as colunas de arquivamento.
-- Antes de rodar, confirme que a edge `prune-job-exports` ja voltou a versao
-- anterior; sem isso ela falha ao gravar `arquivado_em`.
drop index if exists public.idx_job_exports_arquivado;
alter table public.job_exports
  drop column if exists arquivo_objeto,
  drop column if exists arquivo_bytes,
  drop column if exists arquivado_em;
-- O bucket frio NAO e apagado por este desfazer: ele pode ja ter arquivos, e
-- apagar bucket com conteudo e perda de dado. Para remove-lo a mao, so depois
-- de conferir que esta vazio:
--   select id, count(*) from storage.objects where bucket_id = 'job-exports-arquivo' group by id;