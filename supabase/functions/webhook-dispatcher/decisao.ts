/**
 * Decisao do despachante de webhooks depois da resposta do destino (E168).
 *
 * Antes esta regra vivia dentro do `index.ts` (etapa 174), misturada com
 * escrita no banco e disjuntor, e nenhum teste a alcancava. O efeito de errar:
 * 404 de endereco trocado ficava retentando por horas, ou um 503 virava fila
 * morta na primeira falha.
 *
 * Regras:
 *  - 2xx: entrega concluida.
 *  - 4xx definitivo (400, 401, 404, 410...): nova tentativa nao muda o
 *    resultado -> fila morta na hora, sem consumir o disjuntor (o host esta de
 *    pe; o defeito e nosso ou do cadastro).
 *  - 408, 425, 429 e 5xx: temporario -> retenta ate MAX_ATTEMPTS.
 *  - 429: o destino pediu calma -> espera um degrau a mais do que o backoff
 *    normal da mesma tentativa.
 */
import { isRateLimited, isTransientFailure } from "../_shared/retry-classification.ts";

export const MAX_ATTEMPTS_WEBHOOK = 5;

export interface DecisaoEntrega {
  /** Status gravado em `webhook_deliveries.status`. */
  status: "success" | "retrying" | "failed";
  /** Tentativa que acabou de acontecer (1 na primeira). */
  tentativa: number;
  /** Degrau de espera a usar no backoff (normalmente = tentativa). */
  espera: number;
  /** Conta como falha do destino (abre o disjuntor). */
  contaComoFalhaDoDestino: boolean;
  /** Soma em `webhooks.total_failed`. */
  contaComoFalhaDoWebhook: boolean;
  motivo: "entregue" | "definitivo" | "tentativas_esgotadas" | "temporario";
}

export function decidirEntrega(
  status: number | null,
  tentativa: number,
  maxAttempts: number = MAX_ATTEMPTS_WEBHOOK,
): DecisaoEntrega {
  const tentativasUsadas = Math.max(1, Math.trunc(tentativa));

  if (status !== null && status >= 200 && status < 300) {
    return {
      status: "success",
      tentativa: tentativasUsadas,
      espera: tentativasUsadas,
      contaComoFalhaDoDestino: false,
      contaComoFalhaDoWebhook: false,
      motivo: "entregue",
    };
  }

  const temporario = isTransientFailure(status);
  const espera = isRateLimited(status) ? tentativasUsadas + 1 : tentativasUsadas;

  if (!temporario) {
    return {
      status: "failed",
      tentativa: tentativasUsadas,
      espera,
      contaComoFalhaDoDestino: false,
      contaComoFalhaDoWebhook: true,
      motivo: "definitivo",
    };
  }

  const esgotou = tentativasUsadas >= maxAttempts;
  return {
    status: esgotou ? "failed" : "retrying",
    tentativa: tentativasUsadas,
    espera,
    contaComoFalhaDoDestino: true,
    contaComoFalhaDoWebhook: esgotou,
    motivo: esgotou ? "tentativas_esgotadas" : "temporario",
  };
}
