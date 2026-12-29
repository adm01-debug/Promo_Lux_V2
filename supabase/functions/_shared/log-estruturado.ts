/**
 * Linha de log estruturada das edge functions (ADR-006).
 *
 * 41 das 66 edges ainda logavam com `console.error("texto", msg)`: no painel de
 * log do Supabase a mensagem e o erro aparecem em campos diferentes, e nao ha
 * como filtrar por funcao ou por requisicao. O formato aqui e o mesmo que
 * `lusha-reveal` e `instagram-connection-status` ja emitiam a mao
 * (`function`, `level`, `msg`, `detail`, `trace_id`, `ts`), agora num lugar so.
 *
 * O `trace_id` vem do `traceparent` W3C (o front carimba em toda chamada a
 * `/functions/v1/` — `tracingBrowser.ts`); sem cabecalho, sai `null` em vez de
 * inventar um id novo, para nao fingir correlacao que nao existe.
 */
import { getTraceparent, parseTraceparent } from "./tracing.ts";
import { limparDadoPessoalProfundo } from "./limpar-dado-pessoal.ts";

export type LogLevel = "info" | "warn" | "error";

/** Trace id da requisicao, ou null quando nao veio `traceparent` valido. */
export function traceIdDaRequisicao(
  req: Request | null | undefined,
): string | null {
  if (!req) return null;
  const raw = getTraceparent(req.headers);
  if (!raw) return null;
  return parseTraceparent(raw)?.traceId ?? null;
}

/**
 * Emite uma linha JSON no stdout/stderr. Nunca lanca: log que derruba a
 * requisicao e pior do que log que falta.
 */
export function logEstruturado(
  fn: string,
  level: LogLevel,
  msg: string,
  extras: Record<string, unknown> = {},
  req?: Request | null,
): void {
  // E178 / F01-AFL11: e-mail, telefone, CPF/CNPJ e token nao podem chegar ao
  // painel de log. A limpeza vale para a mensagem e para os extras.
  const linha = limparDadoPessoalProfundo({
    function: fn,
    level,
    msg,
    trace_id: traceIdDaRequisicao(req),
    ts: new Date().toISOString(),
    ...extras,
  });
  try {
    const texto = JSON.stringify(linha);
    if (level === "error") console.error(texto);
    else if (level === "warn") console.warn(texto);
    else console.log(texto);
  } catch {
    // Extras com ciclo nao podem derrubar a requisicao.
    console.error(JSON.stringify({ function: fn, level, msg }));
  }
}

export function logInfo(
  fn: string,
  msg: string,
  extras?: Record<string, unknown>,
  req?: Request | null,
) {
  logEstruturado(fn, "info", msg, extras, req);
}

export function logWarn(
  fn: string,
  msg: string,
  extras?: Record<string, unknown>,
  req?: Request | null,
) {
  logEstruturado(fn, "warn", msg, extras, req);
}

export function logErro(
  fn: string,
  msg: string,
  extras?: Record<string, unknown>,
  req?: Request | null,
) {
  logEstruturado(fn, "error", msg, extras, req);
}
