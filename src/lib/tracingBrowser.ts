/**
 * Item 58 (reverificacao 2026-12-05): o front nunca enviava `traceparent`.
 *
 * O `createTraceparent` existia em `src/lib/utils.ts` desde o inicio e nao
 * tinha um unico chamador — a edge `gmaps-proxy` lia o cabecalho, mas ninguem
 * o escrevia, entao toda requisicao comecava uma trilha nova e nenhum log do
 * navegador se ligava ao da edge.
 *
 * Em vez de pedir o cabecalho em cada um dos 41 `functions.invoke`, envolvemos
 * o `fetch` global: invocacao de edge function do supabase-js vira
 * `fetch(<url>/functions/v1/<nome>)`, entao um unico ponto cobre todas as
 * chamadas — inclusive as futuras, sem lembrar de nada.
 *
 * Regras que impedem isso de virar problema:
 *   - `traceparent` so vai para a origem do Supabase. Mandar para terceiros
 *     (Google, Bitrix, qualquer API externa) seria vazar identificador de
 *     trilha para fora;
 *   - requisicao que ja traz `traceparent` (retry, chamada aninhada) e
 *     respeitada;
 *   - o cabecalho e so um identificador aleatorio por requisicao: nao carrega
 *     usuario, e-mail nem organizacao.
 */

import { createTraceparent } from "./utils";

export const TRACEPARENT_HEADER = "traceparent";

/** Caminho em que o supabase-js monta as edge functions. */
const SEGMENTO_FUNCTIONS = "/functions/v1/";

/** Compara apenas origem, ignorando caixa e barra final. */
export function mesmaOrigem(url: string, origem: string): boolean {
  if (!url || !origem) return false;
  const normalizar = (v: string) => v.trim().replace(/\/+$/, "").toLowerCase();
  return (
    normalizar(url).startsWith(normalizar(origem) + "/") ||
    normalizar(url) === normalizar(origem)
  );
}

/** Só vale a pena traçar invocação de edge function. */
export function ehChamadaDeEdgeFunction(url: string, origem: string): boolean {
  return mesmaOrigem(url, origem) && url.includes(SEGMENTO_FUNCTIONS);
}

export interface InstrumentarOpcoes {
  /** Origem do projeto Supabase (`VITE_SUPABASE_URL`). */
  origem: string;
  /** Permite injetar em teste; usa `globalThis.fetch` por padrão. */
  alvo?: { fetch: typeof fetch };
  /** Gerador de cabeçalho; padrão: `createTraceparent` de `utils.ts`. */
  gerar?: () => string;
}

/**
 * Envolve o `fetch` do alvo para carimbar `traceparent` em toda chamada de
 * edge function. Devolve a função de desfazer, usada em teste.
 */
export function instrumentarFetchComTraceparent({
  origem,
  alvo = globalThis as unknown as { fetch: typeof fetch },
  gerar,
}: InstrumentarOpcoes): () => void {
  const original = alvo.fetch;
  if (typeof original !== "function") return () => {};
  const gerador = gerar ?? createTraceparent;

  const instrumentado = function (
    this: unknown,
    input: RequestInfo | URL,
    init?: RequestInit,
  ) {
    try {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      if (!ehChamadaDeEdgeFunction(url, origem))
        return original.call(this, input, init);

      const valor = gerador();
      if (!valor) return original.call(this, input, init);

      // `Request` já traz cabeçalhos dentro dele; clonar preserva corpo,
      // método e sinal — e `init.headers` continua tendo prioridade.
      const base = input instanceof Request ? input : null;
      const cabecalhos = new Headers(
        init?.headers ?? base?.headers ?? undefined,
      );
      if (cabecalhos.has(TRACEPARENT_HEADER))
        return original.call(this, input, init);
      cabecalhos.set(TRACEPARENT_HEADER, valor);

      const novoInit: RequestInit = { ...(init ?? {}), headers: cabecalhos };
      if (base) novoInit.signal = init?.signal ?? base.signal;
      return original.call(this, input, novoInit);
    } catch {
      // Instrumentação nunca pode derrubar a requisição do usuário.
      return original.call(this, input, init);
    }
  } as typeof fetch;

  alvo.fetch = instrumentado;
  return () => {
    if (alvo.fetch === instrumentado) alvo.fetch = original;
  };
}
