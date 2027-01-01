-- E090 - Parte 2: nada e apagado sem antes ser arquivado.
--
-- Antes desta migration, o expurgo (`prune-job-exports`) apagava o objeto do
-- bucket `job-exports` e marcava a linha como `expired`. A conta era
-- "o CSV e derivado, sai de novo em um clique" - mas o CSV e o unico lugar
-- onde aquele momento da coleta existe exatamente como foi entregue, e a
-- regra do plano e explicita: **nada apagado sem arquivar**.
--
-- O que muda: a linha do expurgo guarda, no proprio registro de auditoria do
-- job_exports, a trilha do arquivamento - quando o arquivo saiu do bucket
-- ativo, quantos bytes tinha e o nome do objeto. O conteudo fica no bucket
-- frio `job-exports-arquivo` (mesmo nome de objeto), gravado pela edge antes
-- do DELETE. A coluna `arquivado_em` e o carimbo que o expurgo so grava
-- depois de confirmar a copia.
--
-- A edge passa a recusar o expurgo quando nao conseguir arquivar; sem esta
-- coluna nao havia como provar, depois do fato, que a copia existiu.
--
-- Volta atras: supabase/volta/20261231230000_nada_apagado_sem_arquivar_e090.volta.sql

alter table public.job_exports
  add column if not exists arquivado_em timestamptz,
  add column if not exists arquivo_bytes bigint,
  add column if not exists arquivo_objeto text;

comment on column public.job_exports.arquivado_em is
  'E090: momento em que o CSV foi copiado para o bucket frio job-exports-arquivo, antes do expurgo. NULL = nunca arquivado (ou nunca expurgado).';
comment on column public.job_exports.arquivo_bytes is
  'E090: tamanho em bytes do objeto arquivado no bucket frio.';
comment on column public.job_exports.arquivo_objeto is
  'E090: caminho do objeto dentro de job-exports-arquivo (mesmo nome do objeto ativo).';

-- O expurgo varre por vencimento; sem este indice a nova condicao
-- (`arquivado_em is not null`) forca leitura da tabela inteira.
create index if not exists idx_job_exports_arquivado
  on public.job_exports (created_at)
  where arquivado_em is not null;

-- A coluna e escrita pela edge com service role; o usuario que exportou nao
-- ganha poder de marcar o proprio arquivo como arquivado.
revoke all (arquivado_em, arquivo_bytes, arquivo_objeto) on public.job_exports from anon, authenticated;
grant select (arquivado_em, arquivo_bytes, arquivo_objeto) on public.job_exports to authenticated;
-- Bucket frio do arquivo morto. Privado, sem policy em storage.objects (mesmo
-- motivo do bucket ativo: so a service role da edge toca nele). Sem
-- allowed_mime_types para aceitar exatamente o que o bucket ativo aceita hoje.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('job-exports-arquivo', 'job-exports-arquivo', false, 52428800, ARRAY['text/csv'])
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;