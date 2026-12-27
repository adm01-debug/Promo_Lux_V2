/**
 * CNPJá client — Deno / Edge Function runtime.
 *
 * Problema que este modulo resolve (etapa E088 de
 * docs/plano-execucao-2026-12-25/): `cnpj-enrich` e `cnpj-enrich-worker`
 * montavam cada uma a sua chamada ao CNPJá (URL, cabecalho e prazo repetidos).
 * Quando uma delas mudava, a outra ficava para tras e o mesmo erro do
 * fornecedor chegava diferente nas duas telas.
 *
 * Contrato:
 *  - Base URL: https://api.cnpja.com (com chave) ou https://open.cnpja.com
 *    (sem chave). A escolha continua sendo de quem chama (`useAuth`), porque a
 *    chave decide tambem o limite por minuto e o cache -- nao e do cliente.
 *  - Auth: header `Authorization: <CNPJA_API_KEY>` (a mesma variavel ja usada
 *    pelas duas funcoes). Sem chave, o modo aberto nao manda Authorization.
 *  - Prazo: 15 s, igual ao que as duas funcoes ja usavam.
 *
 * A chamada NAO transforma resposta em erro: devolve o `Response` cru para
 * quem chama aplicar a sua politica (202 na fila, retentativa com recuo,
 * cache de "nao encontrado"). O que o cliente padroniza e o **erro de rede e
 * de prazo**: vira `CnpjaError` com `errorClass` e `retryable`, em vez de um
 * `DOMException` de aborto sem contexto.
 */

const BASE_URL_COM_CHAVE = "https://api.cnpja.com";
const BASE_URL_ABERTA = "https://open.cnpja.com";
const PRAZO_PADRAO_MS = 15_000;

export type CnpjaErrorClass = "network" | "timeout";

export class CnpjaError extends Error {
  constructor(
    public readonly errorClass: CnpjaErrorClass,
    message: string,
    public override readonly cause?: unknown,
  ) {
    super(message);
    this.name = "CnpjaError";
  }

  get retryable(): boolean {
    return true;
  }
}

export interface CnpjaClientOptions {
  /** Chave da CNPJá. Vazio/ausente = modo aberto. */
  apiKey?: string;
  /** Prazo por chamada em ms (padrao 15 s). */
  timeoutMs?: number;
  /** Injetado nos testes; em producao e o `fetch` global. */
  fetchImpl?: typeof fetch;
}

export interface CnpjaCallOptions {
  /** `true` manda o cabecalho de autorizacao. Default: deduz da presenca da chave. */
  useAuth?: boolean;
}

/** Remove pontuacao do CNPJ. `12.345.678/0001-90` -> `12345678000190`. */
export function limparCnpj(cnpj: string): string {
  return (cnpj ?? "").replace(/\D/g, "");
}

function chaveDoAmbiente(): string | undefined {
  if (typeof Deno === "undefined") return undefined;
  try {
    return Deno.env.get("CNPJA_API_KEY") ?? undefined;
  } catch {
    return undefined;
  }
}

export class CnpjaClient {
  private readonly apiKey?: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: CnpjaClientOptions = {}) {
    this.apiKey = options.apiKey ?? chaveDoAmbiente();
    this.timeoutMs = options.timeoutMs ?? PRAZO_PADRAO_MS;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  /** Ha chave configurada? Decide origem do cache (`cnpja` x `cnpja_open`). */
  get temChave(): boolean {
    return !!this.apiKey;
  }

  /** URL que seria usada, sem chamar a rede. Util em teste e em diagnostico. */
  montarUrl(cnpj: string, useAuth?: boolean): string {
    const comChave = useAuth ?? this.temChave;
    const base = comChave ? BASE_URL_COM_CHAVE : BASE_URL_ABERTA;
    return `${base}/office/${limparCnpj(cnpj)}`;
  }

  /**
   * Consulta a ficha do CNPJ. Devolve o `Response` cru; so lanca `CnpjaError`
   * quando nao houve resposta (rede caiu ou prazo estourou).
   */
  async consultar(cnpj: string, options: CnpjaCallOptions = {}): Promise<Response> {
    const comChave = options.useAuth ?? this.temChave;
    const url = this.montarUrl(cnpj, comChave);
    const controller = new AbortController();
    const temporizador = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      return await this.fetchImpl(url, {
        headers: comChave && this.apiKey
          ? { Authorization: this.apiKey, Accept: "application/json" }
          : { Accept: "application/json" },
        signal: controller.signal,
      });
    } catch (err) {
      const abortado = controller.signal.aborted ||
        (err as { name?: string })?.name === "AbortError";
      if (abortado) {
        throw new CnpjaError("timeout", `cnpja_timeout_${this.timeoutMs}ms`, err);
      }
      throw new CnpjaError("network", `cnpja_network: ${(err as Error)?.message ?? err}`, err);
    } finally {
      clearTimeout(temporizador);
    }
  }
}