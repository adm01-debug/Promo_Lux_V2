/**
 * Politica de espera entre tentativas de entrega de webhook e chave do
 * disjuntor por destino.
 *
 * Etapa 175 (G17-5): o codigo esperava 30s / 2min / 8min / 30min, enquanto
 * `docs/webhooks.md:109` promete ao cliente 1min / 5min / 15min / 1h / 6h. O
 * documento e o contrato publicado, entao e o codigo que se alinha a ele. A
 * menor espera (1 min) continua compativel com um agendamento de 1 em 1
 * minuto do entregador (etapa 056).
 *
 * Modulo sem dependencia externa de proposito: assim roda tanto no Deno das
 * edge functions quanto no vitest (`__tests__/webhook-backoff.test.ts`).
 */

/** Espera, em minutos, antes da tentativa seguinte. Indexada por tentativa (1-based). */
export const WEBHOOK_RETRY_DELAYS_MINUTES = [1, 5, 15, 60, 360] as const;

/**
 * Milissegundos de espera depois da tentativa numero `attempts` (1-based).
 * Valor fora da tabela e preso na borda, nunca `undefined`.
 */
export function webhookRetryDelayMs(attempts: number): number {
  const i = Math.min(
    Math.max(Math.trunc(attempts), 1),
    WEBHOOK_RETRY_DELAYS_MINUTES.length,
  ) - 1;
  return WEBHOOK_RETRY_DELAYS_MINUTES[i] * 60_000;
}

/**
 * Etapa 174 (G17-5): nome do servico no disjuntor (`circuit_breakers`) para um
 * destino de webhook. A chave e o host, nao a URL inteira: um cliente com
 * varios caminhos no mesmo servidor fora do ar deve abrir UM disjuntor, e
 * query string nao identifica destino. Host desconhecido (URL invalida) cai
 * num nome fixo, para nunca gerar chave sem limite a partir de entrada do
 * usuario.
 */
export function webhookCircuitService(url: string): string {
  try {
    return `webhook:${new URL(url).host.toLowerCase()}`;
  } catch {
    return "webhook:invalid-url";
  }
}
