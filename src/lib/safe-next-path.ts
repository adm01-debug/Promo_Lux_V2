/**
 * Lê o parâmetro `next` da URL e o valida como caminho relativo same-origin.
 * Evita open redirect: só aceita caminhos que começam com "/" e não com "//".
 */
export function safeNextPath(search: string): string | null {
  const raw = new URLSearchParams(search).get("next");
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}
