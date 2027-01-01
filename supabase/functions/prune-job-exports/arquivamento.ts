/**
 * E090: copia para o bucket frio antes de apagar.
 *
 * Fica fora do `index.ts` para poder ser testado: esta funcao e a unica
 * barreira entre "o expurgo rodou" e "o CSV foi embora para sempre". Quem
 * chama so remove o objeto ativo depois de receber { bytes }.
 */
export const BUCKET_ATIVO = "job-exports";
export const BUCKET_ARQUIVO = "job-exports-arquivo";

/** Só o recorte da Storage API que o arquivamento usa. */
export type Bucket = {
  download: (
    caminho: string,
  ) => Promise<{ data: Blob | null; error: { message: string } | null }>;
  upload: (
    caminho: string,
    conteudo: ArrayBuffer,
    opts: { upsert: boolean; contentType: string },
  ) => Promise<{ error: { message: string } | null }>;
};

export type ClienteStorage = {
  storage: { from: (bucket: string) => Bucket };
};

export async function copiarParaArquivo(
  supabase: ClienteStorage,
  caminho: string,
): Promise<{ bytes: number } | { erro: string }> {
  const { data: original, error: leituraErro } = await supabase.storage
    .from(BUCKET_ATIVO)
    .download(caminho);
  if (leituraErro || !original) {
    return {
      erro: leituraErro?.message ?? "objeto nao encontrado no bucket ativo",
    };
  }
  const conteudo = await original.arrayBuffer();
  const { error: escritaErro } = await supabase.storage
    .from(BUCKET_ARQUIVO)
    .upload(caminho, conteudo, {
      upsert: true,
      contentType: original.type || "text/csv",
    });
  if (escritaErro) {
    return { erro: `arquivo: ${escritaErro.message}` };
  }
  const { data: conferido, error: confErro } = await supabase.storage
    .from(BUCKET_ARQUIVO)
    .download(caminho);
  if (confErro || !conferido) {
    return { erro: confErro?.message ?? "copia nao encontrada no bucket frio" };
  }
  const tamanho = (await conferido.arrayBuffer()).byteLength;
  if (tamanho === 0 || tamanho !== conteudo.byteLength) {
    return {
      erro: `copia com tamanho diferente (${tamanho} vs ${conteudo.byteLength})`,
    };
  }
  return { bytes: tamanho };
}
