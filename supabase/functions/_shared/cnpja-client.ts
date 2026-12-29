// ============================================================================
// _shared/cnpja-client.ts
// Cliente único do CNPJá (E088 / I05-S1).
//
// `cnpj-enrich` (chamada sob demanda) e `cnpj-enrich-worker` (fila) montavam
// cada uma a sua chamada ao CNPJá, com o mesmo prazo e o mesmo cabeçalho -- e,
// portanto, podiam divergir sem ninguém notar. Aqui fica a única definição de:
//   • URL aberta x autenticada;
//   • cabeçalho (Authorization só quando há chave);
//   • prazo, com aborto explícito;
//   • tradução de erro (o que repetir, o que desistir).
//
// Regras duras:
//  • Nunca chamar api.cnpja.com direto fora daqui.
//  • Sem chave, a base é a aberta (open.cnpja.com) -- mesmo limite, menos dados.
//  • Prazo estourado vira `transient: true`: a fila tenta de novo.
// ============================================================================

const BASE_AUTENTICADA = "https://api.cnpja.com/office";
const BASE_ABERTA = "https://open.cnpja.com/office";
export const PRAZO_PADRAO_MS = 15_000;

/** Códigos que valem nova tentativa: limite de uso ou falha do lado do CNPJá. */
export function valeRepetir(status: number): boolean {
  return status === 429 || status >= 500;
}

/** Códigos que significam "o CNPJ não existe lá" e podem ir para o cache. */
export function ehNaoEncontrado(status: number): boolean {
  return status === 404;
}

export function urlDoCnpja(cnpjClean: string, comChave: boolean): string {
  return (comChave ? BASE_AUTENTICADA : BASE_ABERTA) + "/" + cnpjClean;
}

export function cabecalhosDoCnpja(comChave: boolean, chave?: string | null): Record<string, string> {
  return comChave && chave
    ? { Authorization: chave, Accept: "application/json" }
    : { Accept: "application/json" };
}

export interface ResultadoCnpja {
  /** false quando nem chegamos a falar com o CNPJá (prazo/rede). */
  respondeu: boolean;
  status: number;
  corpo: string;
  /** true quando o chamador deve enfileirar/retentar em vez de desistir. */
  transiente: boolean;
  /** motivo legível para a coluna `last_error` da fila. */
  erro: string | null;
}

/**
 * Consulta um CNPJ. Nunca lança: prazo e falha de rede viram
 * `{ respondeu: false, transiente: true }` para o chamador decidir.
 */
export async function consultarCnpja(
  cnpjClean: string,
  opcoes: { chave?: string | null; prazoMs?: number; buscar?: typeof fetch } = {},
): Promise<ResultadoCnpja> {
  const chave = opcoes.chave ?? null;
  const comChave = !!chave;
  const prazoMs = opcoes.prazoMs ?? PRAZO_PADRAO_MS;
  const buscar = opcoes.buscar ?? fetch;
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), prazoMs);
  try {
    const res = await buscar(urlDoCnpja(cnpjClean, comChave), {
      headers: cabecalhosDoCnpja(comChave, chave),
      signal: ctrl.signal,
    });
    const corpo = await res.text().catch(() => "");
    return {
      respondeu: true,
      status: res.status,
      corpo,
      transiente: valeRepetir(res.status),
      erro: res.ok || ehNaoEncontrado(res.status) ? null : `cnpja_${res.status}`,
    };
  } catch (err) {
    const abortado = (err as Error)?.name === "AbortError";
    return {
      respondeu: false,
      status: 0,
      corpo: "",
      transiente: true,
      erro: abortado ? "cnpja_timeout" : ((err as Error)?.message ?? "network_error"),
    };
  } finally {
    clearTimeout(to);
  }
}
