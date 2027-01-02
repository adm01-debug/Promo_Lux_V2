/**
 * contrato-compat.ts — erro de validação em dois contratos ao mesmo tempo.
 *
 * `contrato.ts` define o formato único de 422. Aplicá-lo de uma vez nos
 * endpoints que **terceiros** chamam (extensão de navegador instalada no
 * cliente, Okta/Azure AD no SCIM, integrador da API pública) quebraria quem já
 * está em produção: o cliente antigo lê `{"error":"invalid_body"}` com status
 * 400, não `{"error":"Dados inválidos.","fields":[…]}` com 422.
 *
 * A saída é versionar: o mesmo endpoint responde no formato antigo para quem
 * pede `v1` (ou não pede nada) e no formato único para quem pede `v2`. Enquanto
 * a `v1` existe, ela sai com `Deprecation` e `Sunset` (RFC 9745/8594), para o
 * integrador descobrir pelo próprio tráfego que precisa migrar.
 *
 * Decisões:
 *
 * 1. O corpo da `v1` é **byte a byte** o que o endpoint respondia antes. Quem
 *    escreve o callback `legado` copia o literal do `index.ts`, não uma versão
 *    "melhorada" dele — o teste de contrato cobra exatamente isso.
 * 2. Mesmo na `v1` os cabeçalhos ganham `x-correlation-id` e a versão. Header
 *    novo não quebra cliente nenhum (ninguém valida lista fechada de headers) e
 *    é o que permite achar a chamada no log.
 * 3. O valor recebido continua fora da resposta e do log, como em `contrato.ts`.
 *
 * A leitura do corpo é repetida aqui de propósito, em vez de reaproveitar
 * `validarCorpo`: aquela função monta a resposta unificada por dentro, e aqui a
 * resposta depende da versão pedida. São ~15 linhas; o alternativo seria abrir
 * um ponto de extensão em `contrato.ts` que só este arquivo usaria.
 */

import {
  camposDoSchema,
  type ErroDeCampo,
  type ResultadoValidacao,
  respostaDeValidacao,
  respostaJsonInvalido,
  type SchemaComSafeParse,
} from "./contrato.ts";
import {
  cabecalhosDeVersao,
  type PoliticaDeVersao,
  type VersaoContrato,
} from "./contrato-versao.ts";
import { registrarErroInterno } from "./erro-resposta.ts";
import { limparDadoPessoal } from "./dado-pessoal.ts";

/** O par status + corpo que o endpoint respondia antes da unificação. */
export interface RespostaLegado {
  status: number;
  body: unknown;
}

export interface OpcoesCompat {
  /** Versão já resolvida por `resolverVersao`. */
  versao: VersaoContrato;
  politica: PoliticaDeVersao;
  /** Campos que falharam, no vocabulário de `contrato.ts`. */
  fields: ErroDeCampo[];
  /**
   * Monta a resposta da `v1`. Recebe os campos para quem quiser citar o
   * primeiro erro na mensagem antiga; a maioria ignora o argumento e devolve o
   * literal de sempre.
   */
  legado: (fields: ErroDeCampo[]) => RespostaLegado;
  headers?: Record<string, string>;
  escopo?: string;
  correlacao?: string;
  mensagem?: string;
  /**
   * E503: requisição que falhou. A falha de validação também cai no log (e no
   * painel) com a correlação devolvida — nas duas versões do contrato.
   */
  req?: Request | null;
}

function correlacaoDe(opcoes: { correlacao?: string }): string {
  return opcoes.correlacao ?? crypto.randomUUID().slice(0, 8);
}

/**
 * Resposta de validação na versão pedida.
 *
 * ```ts
 * return respostaDeValidacaoCompat({
 *   versao, politica: POLITICA, fields,
 *   legado: () => ({ status: 400, body: { error: "invalid_body" } }),
 *   headers: corsPara(req), escopo: "extension-ingest",
 * });
 * ```
 */
export function respostaDeValidacaoCompat(opcoes: OpcoesCompat): Response {
  const versaoHeaders = cabecalhosDeVersao(opcoes.versao, opcoes.politica);

  if (opcoes.versao !== "v1") {
    return respostaDeValidacao({
      fields: opcoes.fields,
      headers: { ...(opcoes.headers ?? {}), ...versaoHeaders },
      escopo: opcoes.escopo,
      correlacao: opcoes.correlacao,
      mensagem: opcoes.mensagem,
      req: opcoes.req,
    });
  }

  const correlacao = correlacaoDe(opcoes);
  const { status, body } = opcoes.legado(opcoes.fields);

  // E503: a v1 continua byte a byte igual no corpo, mas a falha também vai para
  // o log com o MESMO id do cabeçalho — senão a chamada da v1 não se acha.
  // O `console.warn` com `(v1)` e `campo:codigo` é o que o teste de
  // compatibilidade cobra (a linha nunca leva o valor recebido).
  registrarErroInterno({
    escopo: opcoes.escopo,
    correlacao,
    codigo: "validacao_falhou",
    detalheInterno: opcoes.fields.map((c) => `${c.field}:${c.code}`).join(","),
    req: opcoes.req,
    codigoHttp: status,
  });
  console.warn(
    limparDadoPessoal(
      `[contrato-compat] ${opcoes.escopo ?? "edge"} validacao_falhou (v1) ` +
        opcoes.fields.map((c) => `${c.field}:${c.code}`).join(",") +
        ` correlation_id=${correlacao}`,
    ),
  );

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...(opcoes.headers ?? {}),
      ...versaoHeaders,
      "Content-Type": "application/json",
      "x-correlation-id": correlacao,
    },
  });
}

/**
 * JSON ilegível, também em duas versões.
 *
 * Na `v2` isto é 400 `json_invalido` (como em `contrato.ts`), não 422: 422 é
 * para JSON bem formado que não passa no schema.
 */
export function respostaJsonInvalidoCompat(
  opcoes: Omit<OpcoesCompat, "fields" | "mensagem">,
): Response {
  const versaoHeaders = cabecalhosDeVersao(opcoes.versao, opcoes.politica);

  if (opcoes.versao !== "v1") {
    return respostaJsonInvalido({
      headers: { ...(opcoes.headers ?? {}), ...versaoHeaders },
      escopo: opcoes.escopo,
      correlacao: opcoes.correlacao,
      req: opcoes.req,
    });
  }

  return respostaDeValidacaoCompat({ ...opcoes, fields: [] });
}

export interface OpcoesValidarCorpoCompat extends Omit<OpcoesCompat, "fields"> {
  /** Corpo ausente vira `{}` em vez de erro. Padrão: `false`. */
  corpoVazioComoObjeto?: boolean;
  /**
   * Resposta da `v1` quando o JSON é ilegível, se diferente da de validação.
   * Omitido, reaproveita `legado`.
   */
  legadoJsonInvalido?: (fields: ErroDeCampo[]) => RespostaLegado;
}

/**
 * Lê o corpo e valida, respondendo no formato da versão pedida.
 *
 * ```ts
 * const r = await validarCorpoCompat(req, Schema, {
 *   versao, politica: POLITICA, headers: corsPara(req), escopo: "public-api",
 *   legado: () => ({ status: 400, body: { error: "invalid_payload" } }),
 * });
 * if (!r.ok) return r.resposta;
 * ```
 */
export async function validarCorpoCompat<T>(
  req: Request,
  schema: SchemaComSafeParse<T>,
  opcoes: OpcoesValidarCorpoCompat,
): Promise<ResultadoValidacao<T>> {
  const jsonInvalido = (): Response =>
    respostaJsonInvalidoCompat({
      ...opcoes,
      req: opcoes.req ?? req,
      legado: opcoes.legadoJsonInvalido ?? opcoes.legado,
    });

  let bruto: unknown;
  try {
    const cru = await req.text();
    if (cru.trim() === "") {
      if (!opcoes.corpoVazioComoObjeto)
        return { ok: false, resposta: jsonInvalido() };
      bruto = {};
    } else {
      bruto = JSON.parse(cru);
    }
  } catch {
    return { ok: false, resposta: jsonInvalido() };
  }

  const r = schema.safeParse(bruto);
  if (r.success) return { ok: true, dados: r.data };
  return {
    ok: false,
    resposta: respostaDeValidacaoCompat({
      ...opcoes,
      req: opcoes.req ?? req,
      fields: camposDoSchema(r.error, bruto),
    }),
  };
}
