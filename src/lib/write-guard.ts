/**
 * O PostgREST não devolve erro quando a RLS barra uma escrita: a resposta é
 * sucesso com zero linhas afetadas. Sem conferir a contagem, a tela anuncia
 * "salvo" enquanto o dado continua o anterior (item 137 da auditoria QA).
 *
 * Use em toda escrita escopada: `.update(...).eq(...).select("id")` e passe o
 * `data` para cá.
 */
export function exigirLinhaGravada(
  linhas: readonly unknown[] | null | undefined,
  mensagem = "Você não tem permissão para alterar este registro.",
): void {
  if (linhas && linhas.length > 0) return;
  throw new Error(mensagem);
}
