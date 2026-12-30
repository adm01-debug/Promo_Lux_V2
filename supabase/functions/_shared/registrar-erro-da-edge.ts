/**
 * E156 (G02-J6): o erro da funcao do servidor cai no mesmo painel do erro de tela.
 *
 * Antes disto o erro de funcao ficava so no log do Supabase: sem agrupamento, e
 * o administrador nao via onde ja olha. Esta funcao grava uma linha em
 * `client_error_reports` com origem 'edge', o nome da funcao e o rastreio da
 * requisicao, no mesmo formato que o coletor do navegador usa.
 *
 * Regras:
 *   - nunca lanca: relatar erro que derruba a resposta e pior do que nao relatar;
 *   - nunca grava corpo de requisicao, cabecalho, e-mail ou token — so a mensagem
 *     tecnica, que passa pelo mesmo filtro de dado pessoal do log estruturado;
 *   - agrupa pelo fingerprint da edge `error-report` (origem + mensagem sem IDs);
 *   - so grava quando ha `traceparent`, porque o rastreio e o que liga o erro ao
 *     log; requisicao sem rastreio continua so no log.
 */

import { limparDadoPessoal } from "./dado-pessoal.ts";
import { fetchComPrazo } from "./fetch-timeout.ts";
import { traceIdDaRequisicao } from "./log-estruturado.ts";

const MAX_MESSAGE = 1000;

interface OpcoesRegistro {
  /** Nome da funcao, o mesmo que vai no log estruturado. */
  funcao: string;
  /** Erro capturado. Pode ser qualquer coisa que o `catch` entregou. */
  erro: unknown;
  /** Requisicao que falhou; dela sai o `traceparent` e o user-agent. */
  req?: Request | null;
  /** Codigo HTTP devolvido ao navegador, quando o erro ja foi respondido. */
  codigoHttp?: number;
  /** Codigo de erro do contrato (ex.: `interno`), para a mensagem. */
  codigo?: string;
}

/** Trace id da requisicao no formato uuid (a coluna do painel e `uuid`). */
export function traceIdUuid(req: Request | null | undefined): string | null {
  const hex = traceIdDaRequisicao(req);
  if (!hex || hex.length !== 32) return null;
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

/** Mensagem tecnica do erro, sem dado pessoal, truncada. */
export function mensagemDoErro(erro: unknown, codigo?: string): string {
  let bruta: string;
  if (erro instanceof Error) bruta = erro.message || erro.name || "Error";
  else if (typeof erro === "string") bruta = erro;
  else if (erro && typeof erro === "object") {
    const objeto = erro as { message?: unknown };
    bruta = typeof objeto.message === "string" ? objeto.message : "";
    if (!bruta) {
      try {
        bruta = JSON.stringify(erro);
      } catch {
        bruta = "";
      }
    }
  } else bruta = String(erro ?? "");
  const texto = limparDadoPessoal(bruta).trim() || "erro sem mensagem";
  const comCodigo = codigo ? `[${codigo}] ${texto}` : texto;
  return comCodigo.slice(0, MAX_MESSAGE);
}

/** Mesma normalizacao da edge `error-report`, para agrupar os dois no painel. */
export async function fingerprintarEdge(
  funcao: string,
  mensagem: string,
): Promise<string> {
  const normalizada = mensagem
    .replace(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
      "<uuid>",
    )
    .replace(/\d+/g, "<n>")
    .slice(0, 200);
  const bytes = new TextEncoder().encode(`edge|${funcao}|${normalizada}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

/**
 * Grava o erro da funcao no painel. Devolve `true` quando a linha foi gravada.
 *
 * Chamar e esperar (`await`) quando a resposta ainda vai sair; chamar sem esperar
 * no caminho de erro fatal, onde a funcao pode ser encerrada antes.
 */
export async function registrarErroDaEdge(
  opcoes: OpcoesRegistro,
): Promise<boolean> {
  try {
    const traceId = traceIdUuid(opcoes.req);
    if (!traceId) return false;

    const base = Deno.env.get("SUPABASE_URL") ?? "";
    const chave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!base || !chave) return false;

    const mensagem = mensagemDoErro(opcoes.erro, opcoes.codigo);
    // `fetchComPrazo` (A-072): o painel lento nao pode segurar a resposta.
    const resposta = await fetchComPrazo(
      `${base}/functions/v1/error-report`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${chave}`,
        },
        body: JSON.stringify({
          message: mensagem,
          origem: "edge",
          edge_function: opcoes.funcao,
          trace_id: traceId,
          codigo_http: opcoes.codigoHttp ?? 500,
          url: opcoes.req
            ? `${opcoes.funcao} ${new URL(opcoes.req.url).pathname}`.slice(
                0,
                500,
              )
            : opcoes.funcao,
          user_agent: opcoes.req?.headers.get("user-agent") ?? null,
          fingerprint: await fingerprintarEdge(opcoes.funcao, mensagem),
        }),
      },
      { prazoMs: 3000, rotulo: "painel-de-erro" },
    );
    return resposta.ok || resposta.status === 204;
  } catch {
    return false;
  }
}
