/**
 * Etapa 232 (G18-2): teto de requisicoes por hora nas edge functions pagas.
 *
 * `_shared/api-rate-limit.ts` resolve o caso da API publica, onde a contagem
 * vem junto da autenticacao por X-API-Key (`authenticate_api_key`). As funcoes
 * chamadas com JWT de usuario nao passam por ali, entao a contagem e um
 * statement proprio: a RPC `check_org_function_rate_limit`
 * (`20261202132100_limite_requisicoes_funcoes_pagas.sql`), que incrementa e
 * decide no mesmo comando.
 *
 * Regra de falha, igual a da etapa 038: FECHADO. Sem decisao da RPC a chamada
 * paga e recusada com 503, com a mesma tolerancia curta de 60 s para nao
 * derrubar o cliente por um soluco de banco.
 */

import {
  noteRateLimitSuccess,
  withinFailOpenTolerance,
} from "./api-rate-limit.ts";

/** So o que esta modulo usa do client do supabase-js (mantem o arquivo testavel). */
export interface RpcCapableClient {
  rpc(
    fn: string,
    args: Record<string, unknown>,
  ): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

export interface FunctionRateLimitInput {
  /** Nome da edge function, como aparece em `supabase/functions/`. */
  functionName: string;
  /** Organizacao que paga a chamada. Preferida quando a funcao a conhece. */
  organizationId?: string | null;
  /** Usado so quando nao ha organizacao no fluxo (caso do `ai-agent`). */
  userId?: string | null;
  /** Teto por hora para o escopo. */
  limitPerHour: number;
}

export interface FunctionRateLimitDecision {
  /** true = pode seguir com a chamada paga. */
  allowed: boolean;
  currentCount: number | null;
  resetAt: string | null;
  /** Status HTTP a devolver quando `allowed` e false (429 ou 503). */
  status: 429 | 503;
  /** Valor do header `Retry-After`, em segundos. */
  retryAfter: string;
  /** Codigo de erro estavel para o corpo da resposta. */
  error: "rate_limit_exceeded" | "rate_limit_unavailable";
  limit: number;
}

function segundosAte(resetAt: string | null): string {
  if (!resetAt) return "3600";
  const ms = new Date(resetAt).getTime() - Date.now();
  if (!Number.isFinite(ms)) return "3600";
  return String(Math.max(1, Math.ceil(ms / 1000)));
}

/**
 * Consulta (e incrementa) o contador do escopo. Devolve `null` quando a
 * chamada esta liberada; devolve a decisao de recusa quando nao esta, para o
 * chamador transformar em resposta HTTP.
 */
export async function checkFunctionRateLimit(
  supabase: RpcCapableClient,
  input: FunctionRateLimitInput,
): Promise<FunctionRateLimitDecision | null> {
  const scopeKind = input.organizationId ? "organization" : "user";
  const scopeId = input.organizationId ?? input.userId ?? null;

  const indisponivel = (): FunctionRateLimitDecision | null => {
    // Tolerancia curta: um soluco momentaneo nao derruba o cliente, mas sem
    // nenhuma contagem bem-sucedida recente a chamada paga e recusada.
    if (withinFailOpenTolerance()) return null;
    return {
      allowed: false,
      currentCount: null,
      resetAt: null,
      status: 503,
      retryAfter: "5",
      error: "rate_limit_unavailable",
      limit: input.limitPerHour,
    };
  };

  if (!scopeId) return indisponivel();

  const { data, error } = await supabase.rpc("check_org_function_rate_limit", {
    _function_name: input.functionName,
    _scope_kind: scopeKind,
    _scope_id: scopeId,
    _limit: input.limitPerHour,
  });

  if (error) return indisponivel();

  const row = (Array.isArray(data) ? data[0] : data) as
    | { allowed?: unknown; current_count?: unknown; reset_at?: unknown }
    | null
    | undefined;

  if (!row || typeof row.allowed !== "boolean") return indisponivel();

  noteRateLimitSuccess();

  const currentCount = typeof row.current_count === "number" ? row.current_count : null;
  const resetAt = typeof row.reset_at === "string" ? row.reset_at : null;

  if (row.allowed) return null;

  return {
    allowed: false,
    currentCount,
    resetAt,
    status: 429,
    retryAfter: segundosAte(resetAt),
    error: "rate_limit_exceeded",
    limit: input.limitPerHour,
  };
}

/** Corpo JSON da recusa, para as funcoes devolverem a mesma forma. */
export function rateLimitResponseBody(d: FunctionRateLimitDecision): Record<string, unknown> {
  return d.error === "rate_limit_exceeded"
    ? {
      error: d.error,
      detail: `Limite de ${d.limit} chamadas por hora atingido nesta conta. Tente novamente depois do reinicio da janela.`,
      used: d.currentCount,
      limit: d.limit,
      reset_at: d.resetAt,
    }
    : {
      error: d.error,
      detail: "Nao foi possivel verificar o limite de uso. Tente novamente em instantes.",
    };
}
