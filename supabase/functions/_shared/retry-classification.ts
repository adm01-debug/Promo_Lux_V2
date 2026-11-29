/**
 * Classifica se falhas de chamadas a servi?os externos devem ser retentadas.
 *
 * A regra ? a mesma usada pelo worker de raspagem: erro de rede/timeout e
 * falha do servidor do destino s?o tempor?rios; 4xx ? erro da requisi??o e
 * repetir n?o vai mudar o resultado ? exceto 408 (timeout do destino), 425
 * (cedo demais) e 429 (limite de requisi??es), que s?o transit?rios e, no
 * caso do 429, devem esperar mais antes da pr?xima tentativa.
 */
export function isTransientFailure(status: number | null): boolean {
  if (status === null) return true; // rede, DNS, timeout, abort
  if (status === 408 || status === 425 || status === 429) return true;
  if (status >= 500) return true;
  return false;
}

/** 429 ? limite do destino: esperar mais do que o backoff normal. */
export function isRateLimited(status: number | null): boolean {
  return status === 429;
}
