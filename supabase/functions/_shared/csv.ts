/**
 * E050 / A-089: mesma regra de `src/lib/exportCSV.ts` (sanitizeCell) para uso
 * nas funcoes de borda, que nao importam de `src/`.
 *
 * Sem isso, uma celula que comeca com `=`, `+`, `-`, `@`, tab ou CR vira
 * formula ao abrir a planilha exportada — e o dado vem de fora (nome de
 * empresa, e-mail, campo cru de raspagem), entao e execucao remota disfarcada
 * de planilha. Numeros negativos legitimos (`-5`, saldo, delta) NAO recebem o
 * apostrofo, senao a coluna numerica viraria texto corrompido.
 */
export const DANGEROUS_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];

export function sanitizeCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (
    str.length > 0 &&
    DANGEROUS_PREFIXES.some((p) => str.startsWith(p)) &&
    Number.isNaN(Number(str))
  ) {
    return `'${str}`;
  }
  return str;
}
