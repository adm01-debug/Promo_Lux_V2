// Tempo-limite para chamadas a serviços externos (etapas 181–190 de
// docs/qa/04-PLANO.md, achado G18-1).
//
// Problema que este módulo resolve: `fetch` sem `signal` espera
// indefinidamente. Quando o fornecedor fica lento, a edge function trava até o
// limite da plataforma, o ciclo seguinte do cron se sobrepõe e a fila para.
//
// O prazo é implementado com `AbortSignal.timeout`, que é o padrão já usado
// pelos clientes compartilhados deste repositório (`_shared/bitrix-client.ts:86`,
// `_shared/lusha-client.ts:223`, `health/index.ts:70`). O sinal continua ativo
// enquanto o corpo da resposta é lido, então `await res.json()` logo depois da
// chamada também fica coberto pelo mesmo prazo.
//
// Ao estourar, a chamada rejeita com `TempoLimiteExcedidoError` — um erro com
// nome próprio, para o chamador poder registrar o motivo em vez de só
// "AbortError".

/** Prazos por tipo de chamada, em milissegundos. */
export const PRAZOS_MS = {
  /** Envio de e-mail pelo provedor (Gmail/Graph). */
  envioEmail: 20_000,
  /** Troca/renovação de token OAuth e leitura de perfil. */
  oauth: 15_000,
  /** Leitura de caixa de entrada (listagem e mensagem). */
  leituraEmail: 20_000,
  /** Geração de texto por modelo de IA — legitimamente mais longa. */
  ia: 60_000,
  /** Portal de automação externa (Apify): disparo e consulta de execução. */
  automacaoExterna: 30_000,
  /** Aviso interno entre edge functions (ex.: workflow-engine -> push-send). */
  avisoInterno: 10_000,
  /** Enriquecimento de contato (Lusha). */
  enriquecimento: 20_000,
  /** Busca de lugares (Google Places via gateway). */
  buscaLugares: 20_000,
  /**
   * Canal de consulta ao banco (mcp-query). Acima do `statement_timeout` de
   * 10s que `public.run_readonly_query` aplica, para a resposta de erro do
   * banco chegar antes de a função desistir.
   */
  consulta: 15_000,
} as const;

/** Prazo usado quando o chamador não informa nenhum. */
export const PRAZO_PADRAO_MS = 20_000;

/** Erro lançado quando a chamada externa não respondeu dentro do prazo. */
export class TempoLimiteExcedidoError extends Error {
  readonly prazoMs: number;
  readonly rotulo: string;

  constructor(rotulo: string, prazoMs: number) {
    super(`tempo-limite de ${prazoMs}ms excedido ao chamar ${rotulo}`);
    this.name = "TempoLimiteExcedidoError";
    this.rotulo = rotulo;
    this.prazoMs = prazoMs;
  }
}

export interface OpcoesFetchComPrazo {
  /** Prazo total da chamada, em milissegundos. Padrão: `PRAZO_PADRAO_MS`. */
  prazoMs?: number;
  /**
   * Identificação da chamada na mensagem de erro. Padrão: só o host do
   * endereço — a URL inteira pode conter token em query string, e mensagem de
   * erro vai para log.
   */
  rotulo?: string;
}

/** Host do destino, para a mensagem de erro, sem query string nem caminho. */
export function rotuloDoDestino(input: string | URL | Request): string {
  const bruto = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  try {
    return new URL(bruto).host;
  } catch {
    return "destino desconhecido";
  }
}

/**
 * `fetch` com prazo. Em vez de esperar para sempre, rejeita com
 * `TempoLimiteExcedidoError` quando o fornecedor não responde a tempo.
 *
 * ```ts
 * const res = await fetchComPrazo(url, { method: "POST", body }, { prazoMs: PRAZOS_MS.envioEmail });
 * ```
 */
export async function fetchComPrazo(
  input: string | URL | Request,
  init: RequestInit = {},
  opcoes: OpcoesFetchComPrazo = {},
): Promise<Response> {
  const prazoMs = opcoes.prazoMs ?? PRAZO_PADRAO_MS;
  if (!Number.isFinite(prazoMs) || prazoMs <= 0) {
    throw new TypeError(`prazoMs inválido: ${String(opcoes.prazoMs)}`);
  }
  const rotulo = opcoes.rotulo ?? rotuloDoDestino(input);

  const doPrazo = AbortSignal.timeout(prazoMs);
  let estourouPrazo = false;
  doPrazo.addEventListener("abort", () => { estourouPrazo = true; }, { once: true });

  const externo = init.signal ?? undefined;
  let signal: AbortSignal = doPrazo;
  if (externo) {
    if (externo.aborted) {
      signal = externo;
    } else {
      const combinado = new AbortController();
      doPrazo.addEventListener("abort", () => combinado.abort(doPrazo.reason), { once: true });
      externo.addEventListener("abort", () => combinado.abort(externo.reason), { once: true });
      signal = combinado.signal;
    }
  }

  try {
    return await fetch(input, { ...init, signal });
  } catch (err) {
    // `estourouPrazo` é a prova de que o aborto veio do nosso prazo, e não de
    // um cancelamento do chamador; o nome do erro varia entre runtimes.
    if (estourouPrazo || (err as Error)?.name === "TimeoutError") {
      throw new TempoLimiteExcedidoError(rotulo, prazoMs);
    }
    throw err;
  }
}
