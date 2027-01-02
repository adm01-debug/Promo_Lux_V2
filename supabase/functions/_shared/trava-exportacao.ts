/**
 * E090: a exportação de planilha fica desligada por padrão, também no servidor.
 * Libera só a tela listada no secret `TELAS_EXPORTACAO_LIBERADAS` (mesmos nomes
 * de `VITE_TELAS_EXPORTACAO_LIBERADAS`, separados por vírgula; `*` = todas).
 */
export const AVISO_EXPORTACAO_DESLIGADA =
  "A exportação de planilhas está desligada: nenhuma informação sai do sistema. Fale com o administrador.";

export function exportacaoLiberada(tela: string): boolean {
  const telas = (Deno.env.get("TELAS_EXPORTACAO_LIBERADAS") ?? "")
    .split(",")
    .map((t) => t.trim());
  return telas.includes("*") || telas.includes(tela);
}
