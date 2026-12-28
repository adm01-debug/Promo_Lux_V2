/**
 * Decisoes da consulta de CNPJ, isoladas do Deno para poderem ser testadas.
 *
 * A regra de negocio e simples mas cara quando erra: cada consulta ao provedor
 * custa requisicao (e credito, quando ha chave). Consultar de novo o que ja
 * esta no cache, ou perder para sempre um CNPJ que falhou por rede, mexe direto
 * no bolso. Aqui ficam as tres decisoes: usar o cache, enfileirar ou consultar.
 */

export const TTL_SUCCESS_MS = 30 * 24 * 60 * 60 * 1000;
export const TTL_NOT_FOUND_MS = 24 * 60 * 60 * 1000;

export interface EntradaCache {
  source: string | null;
  status: string | null;
  payload: unknown;
  expires_at: string | null;
}

export type DecisaoDeCache =
  /** O CNPJ ja foi consultado e o resultado vale. */
  | { tipo: "cache_hit"; status: "success" | "not_found"; source: string | null; payload: unknown }
  /** Nada em cache, ou cache vencido: precisa ir ao provedor. */
  | { tipo: "consultar"; motivo: "sem_cache" | "vencido" };

/**
 * Um resultado em cache serve enquanto nao venceu. Cache vencido e o mesmo que
 * nada: um CNPJ pode ter sido baixado, mudado de nome ou reaberto.
 */
export function decidirCache(
  entrada: EntradaCache | null | undefined,
  agora: number = Date.now(),
): DecisaoDeCache {
  if (!entrada || !entrada.expires_at) return { tipo: "consultar", motivo: "sem_cache" };

  const venceEm = new Date(entrada.expires_at).getTime();
  if (!Number.isFinite(venceEm) || venceEm <= agora) {
    return { tipo: "consultar", motivo: "vencido" };
  }

  if (entrada.status === "success" || entrada.status === "not_found") {
    return { tipo: "cache_hit", status: entrada.status, source: entrada.source, payload: entrada.payload };
  }

  // Registro em cache sem status conhecido nao serve para nada.
  return { tipo: "consultar", motivo: "sem_cache" };
}

export type DecisaoDoProvedor =
  | { tipo: "not_found"; ttlMs: number }
  | { tipo: "enfileirar"; motivo: "provedor_sem_vaga" | "provedor_instavel"; detalhe: string }
  | { tipo: "falhar"; status: number }
  | { tipo: "salvar"; ttlMs: number };

/**
 * O que fazer com a resposta do provedor de CNPJ.
 *
 * 404 e resultado (empresa inexistente na base), nao erro: vai para o cache
 * com TTL curto. 429 e 5xx sao instabilidade: o item volta para a fila em vez
 * de virar erro na cara do usuario. Qualquer outro 4xx e erro do pedido e sobe.
 */
export function decidirProvedor(
  status: number,
  corpoDoErro: string = "",
): DecisaoDoProvedor {
  if (status === 404) return { tipo: "not_found", ttlMs: TTL_NOT_FOUND_MS };
  if (status === 429 || status >= 500) {
    return {
      tipo: "enfileirar",
      motivo: status === 429 ? "provedor_sem_vaga" : "provedor_instavel",
      detalhe: `provider_${status}: ${corpoDoErro.slice(0, 300)}`,
    };
  }
  if (status >= 400) return { tipo: "falhar", status };
  return { tipo: "salvar", ttlMs: TTL_SUCCESS_MS };
}

/**
 * Falha de rede na chamada do provedor nunca vira erro para o usuario: o
 * CNPJ volta para a fila e e tentado de novo pelo worker.
 */
export function decisaoDeRede(mensagem: string): { tipo: "enfileirar"; motivo: "network_error"; detalhe: string } {
  return { tipo: "enfileirar", motivo: "network_error", detalhe: mensagem };
}
