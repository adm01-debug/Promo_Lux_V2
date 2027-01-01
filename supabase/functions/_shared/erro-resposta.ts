// Formato único das respostas de erro das edge functions (etapas 179 e 180 de
// docs/qa/04-PLANO.md, achados G22-7 e G22-6).
//
// Problema que este módulo resolve:
//
//   179 — três contratos de erro conviviam: `{error}` (24 funções), `{ok,error}`
//         (15) e texto puro. Quem integra precisava tratar os três, e a tela nem
//         sempre conseguia mostrar a mensagem.
//   180 — a mensagem crua do banco, o host do fornecedor e o rastro de execução
//         chegavam ao cliente, prontos para quem quisesse mapear o interior.
//
// O formato escolhido é o mais usado hoje — `{ error: <texto> }` — acrescido de
// dois campos novos, ambos aditivos (nenhuma tela existente deixa de funcionar,
// porque todas leem `data.error`):
//
//   {
//     "error": "Falha ao consultar o banco.",   // texto genérico, seguro
//     "code": "consulta_falhou",                 // código ESTÁVEL, para o front
//     "correlation_id": "9f2c…"                  // mesma chave no log
//   }
//
// `error` continua sendo o texto que a tela mostra; `code` é a parte estável
// para o código do front decidir o que fazer; `correlation_id` é o que permite
// o diagnóstico continuar possível sem expor estrutura interna: o detalhe real
// vai para o log com a MESMA chave, nunca para o corpo da resposta.
//
// A separação é estrutural, não uma convenção: `detalheInterno` só existe no
// caminho do log. Não há como vazá-lo pelo corpo usando este módulo.

import { registrarErroDaEdge } from "./registrar-erro-da-edge.ts";

/** Cabeçalho em que a correlação também viaja, para rastrear sem ler o corpo. */
export const CABECALHO_CORRELACAO = "x-correlation-id";

/**
 * Marca de tráfego de teste (E503). É o cabeçalho `x-test: 1` — mesma ideia do
 * `api_keys.interna` da E149, mas para QUALQUER função do servidor: a sonda, o
 * ensaio e o teste automático mandam a marca e o log diz `teste: true`, então o
 * painel de erro e o diagnóstico separam isso do uso real do cliente.
 *
 * A marca NÃO dispensa login, permissão nem validação: ela só é LIDA depois de
 * a requisição já ter passado por tudo, e só muda o que o log diz.
 */
export const CABECALHO_TESTE = "x-test";

/** Valores que ligam a marca. Qualquer outro (inclusive `0`) não liga. */
const VALORES_DE_MARCA = new Set(["1", "true", "sim"]);

/** `true` quando a requisição veio marcada como tráfego de teste. */
export function ehRequisicaoDeTeste(req?: Request | null): boolean {
  if (!req) return false;
  const marca = req.headers.get(CABECALHO_TESTE);
  return marca ? VALORES_DE_MARCA.has(marca.trim().toLowerCase()) : false;
}

/** Corpo único de erro. `error` é o texto exibível; `code`, a parte estável. */
export interface CorpoErro {
  error: string;
  code: string;
  correlation_id: string;
}

export interface OpcoesRespostaErro {
  /** Código HTTP. Erro nunca sai com 2xx (etapas 191/192). */
  status: number;
  /** Código estável de erro, em minúsculas com `_` (ex.: `consulta_falhou`). */
  codigo: string;
  /** Texto genérico mostrado ao cliente. Sem nome de tabela, host ou token. */
  mensagem: string;
  /** Cabeçalhos da resposta (CORS, normalmente). */
  headers?: Record<string, string>;
  /** Reaproveita uma correlação já emitida pela função; senão, gera uma. */
  correlacao?: string;
  /**
   * Detalhe real da falha (erro do Postgres, corpo do fornecedor, exceção).
   * Vai **somente** para o log, junto da correlação. Nunca para o corpo.
   */
  detalheInterno?: unknown;
  /** Nome da função, para achar a linha no log (ex.: `mcp-query`). */
  escopo?: string;
}

/** Identificador de correlação novo. */
export function novaCorrelacao(): string {
  return crypto.randomUUID();
}

/**
 * Resumo do detalhe para o log: mensagem de `Error`, texto truncado ou o tipo.
 *
 * Trunca em 500 caracteres porque corpo de resposta de fornecedor pode vir com
 * megabytes e o log é cobrado por volume.
 */
export function detalheParaLog(detalhe: unknown): string {
  if (detalhe === undefined || detalhe === null) return "";
  if (detalhe instanceof Error) return `${detalhe.name}: ${detalhe.message}`;
  if (typeof detalhe === "string") return detalhe.slice(0, 500);
  try {
    return JSON.stringify(detalhe).slice(0, 500);
  } catch {
    return String(detalhe).slice(0, 500);
  }
}

/**
 * Registra o detalhe interno no log com a correlação devolvida ao cliente.
 *
 * Sem isto a etapa 180 trocaria um problema por outro: mensagem genérica no
 * cliente e nenhum rastro para o diagnóstico.
 */
export function registrarErroInterno(opcoes: {
  escopo?: string;
  correlacao: string;
  codigo: string;
  detalheInterno?: unknown;
  /**
   * E156: requisicao que falhou. Quando vem, o erro tambem cai no painel
   * (`client_error_reports`, origem 'edge'), amarrado pelo `traceparent`.
   * Sem ela, so o log e escrito — nada muda para quem nao passa a requisicao.
   */
  req?: Request | null;
  /**
   * E503: status que a requisicao devolveu, para o painel nao registrar 500 em
   * falha de validacao (que e 400/422). Padrao 500, como antes.
   */
  codigoHttp?: number;
}): void {
  const detalhe = detalheParaLog(opcoes.detalheInterno);
  const deTeste = ehRequisicaoDeTeste(opcoes.req);
  // E503: a falha de VALIDACAO tambem vai para o painel. Antes so o 500 iam;
  // agora o 400/422 que a camada de contrato gera tambem, sempre pela marca
  // `req` que a camada passa. Nada muda para quem nao passa a requisicao.
  if (opcoes.req) {
    // Sem `await`: o log e a resposta nao podem esperar o painel.
    void registrarErroDaEdge({
      funcao: opcoes.escopo ?? "edge",
      erro: opcoes.detalheInterno ?? opcoes.codigo,
      req: opcoes.req,
      codigo: opcoes.codigo,
      codigoHttp: opcoes.codigoHttp ?? 500,
    });
  }
  console.error(JSON.stringify({
    level: "error",
    scope: opcoes.escopo ?? "edge",
    code: opcoes.codigo,
    correlation_id: opcoes.correlacao,
    detail: detalhe || undefined,
    ...(deTeste ? { teste: true } : {}),
  }));
}

/** Monta só o corpo, para quem já tem o `Response` pronto. */
export function corpoDeErro(
  codigo: string,
  mensagem: string,
  correlacao: string,
): CorpoErro {
  return { error: mensagem, code: codigo, correlation_id: correlacao };
}

/**
 * Resposta de erro no formato único, com o detalhe interno indo para o log.
 *
 * ```ts
 * return respostaDeErro({
 *   status: 500, codigo: "consulta_falhou",
 *   mensagem: "Falha ao executar a consulta.",
 *   detalheInterno: erroDoPostgres, escopo: "mcp-query", headers: CORS,
 * });
 * ```
 */
export function respostaDeErro(opcoes: OpcoesRespostaErro): Response {
  // Erro com código 2xx é exatamente o defeito das etapas 191/192: quem
  // monitora lê o código HTTP e marca verde. Barrar aqui impede a reintrodução.
  if (opcoes.status < 400) {
    throw new RangeError(
      `respostaDeErro exige status >= 400; recebeu ${opcoes.status}`,
    );
  }
  const correlacao = opcoes.correlacao ?? novaCorrelacao();
  registrarErroInterno({
    escopo: opcoes.escopo,
    correlacao,
    codigo: opcoes.codigo,
    detalheInterno: opcoes.detalheInterno,
  });
  return new Response(
    JSON.stringify(corpoDeErro(opcoes.codigo, opcoes.mensagem, correlacao)),
    {
      status: opcoes.status,
      headers: {
        ...(opcoes.headers ?? {}),
        "Content-Type": "application/json",
        [CABECALHO_CORRELACAO]: correlacao,
      },
    },
  );
}
