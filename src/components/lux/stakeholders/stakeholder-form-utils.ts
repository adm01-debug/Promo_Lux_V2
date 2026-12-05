/** Converte campo opcional em `null` para não gravar string vazia no banco. */
export function comoOpcional(valor: string): string | null {
  const limpo = valor.trim();
  return limpo === "" ? null : limpo;
}

/**
 * Normaliza a lista de tags: sem espaços nas pontas, sem vazias, sem repetida
 * (comparação sem diferenciar maiúsculas) e no máximo 20.
 */
export function normalizarTags(tags: string[]): string[] {
  const vistas = new Set<string>();
  const saida: string[] = [];
  for (const bruta of tags) {
    const tag = bruta.trim().replace(/^#/, "");
    if (!tag) continue;
    const chave = tag.toLowerCase();
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    saida.push(tag);
    if (saida.length === 20) break;
  }
  return saida;
}
