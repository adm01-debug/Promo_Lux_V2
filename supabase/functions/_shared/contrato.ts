// Contrato de entrada das edge functions: validação de corpo e o formato único
// da resposta 422.
//
// Problema que este módulo resolve: `erro-resposta.ts` já unificou o corpo de
// erro em `{ error, code, correlation_id }`, mas a falha de VALIDAÇÃO ficou de
// fora e seguia em três formatos diferentes:
//
//   web-scrape-enqueue    400 { error: "invalid_body", details: <flatten do zod> }
//   email-writer-bulk     422 { error: "...", ... }
//   workflow-engine       422 { error: "Step sem organizacao" }
//
// Quem integra não conseguia dizer QUAL campo reprovou sem ler o formato do
// zod, que muda entre versões da biblioteca. E a maior parte dos endpoints não
// validava nada: o corpo ia direto para o banco.
//
// Aqui a falha de validação tem um formato só, com a lista de campos:
//
//   HTTP 422
//   {
//     "error": "Dados inválidos.",            // texto exibível
//     "code": "validacao_falhou",             // código estável do erro
//     "correlation_id": "9f2c…",              // mesma chave no log
//     "fields": [                             // o que reprovou, campo a campo
//       { "field": "url",        "code": "campo_obrigatorio", "message": "Campo obrigatório ausente." },
//       { "field": "formats[0]", "code": "valor_nao_aceito",  "message": "Valor não aceito. Aceitos: markdown, html, links." }
//     ]
//   }
//
// Duas decisões que valem registro:
//
// 1. 422 é para corpo BEM FORMADO que não passa no schema. Corpo que nem é JSON
//    continua 400 (`json_invalido`): não dá para apontar campo nenhum em algo
//    que o parser não leu. É a semântica do HTTP, e quem integra distingue
//    "mandei JSON quebrado" de "mandei campo errado".
//
// 2. O valor recebido NUNCA entra na resposta nem no log. Corpo de requisição
//    carrega e-mail, telefone, cookie e, em alguns endpoints, token no próprio
//    campo. A resposta diz o NOME do campo e o que se esperava dele — nunca o
//    que veio.
//
// Este módulo não importa zod de propósito. Ele recebe qualquer objeto com
// `safeParse` (tipagem estrutural), então serve ao zod 3 das edge functions e
// ao zod 4 do front/testes sem duplicar o mapeamento, e o mapeamento cobre o
// formato de issue das DUAS versões (ver `codigoDaFalha`).

import {
  CABECALHO_CORRELACAO,
  novaCorrelacao,
  registrarErroInterno,
} from "./erro-resposta.ts";

/** Código estável do erro de validação. Não muda. */
export const CODIGO_VALIDACAO = "validacao_falhou";

/** Código estável do corpo que não é JSON. */
export const CODIGO_JSON_INVALIDO = "json_invalido";

/** Status das falhas de validação de schema. */
export const STATUS_VALIDACAO = 422;

/** Texto exibível padrão. A tela mostra isto; `fields` é para o código. */
export const MENSAGEM_VALIDACAO = "Dados inválidos.";

/** Teto de campos na resposta. Corpo com 300 erros não ajuda ninguém. */
export const MAX_CAMPOS = 50;

/**
 * Códigos de falha por campo. São parte do contrato público: o front decide o
 * que fazer com base neles, então não podem ser renomeados sem versionar.
 */
export type CodigoDeCampo =
  /** Campo exigido pelo schema não veio no corpo. */
  | "campo_obrigatorio"
  /** Veio, mas com outro tipo (texto onde se espera número, etc.). */
  | "tipo_invalido"
  /** Veio vazio onde o schema exige conteúdo (texto "" ou lista []). */
  | "valor_vazio"
  /** Fora do mínimo/máximo (tamanho de texto, tamanho de lista, faixa numérica). */
  | "fora_do_intervalo"
  /** Não está entre os valores aceitos (enum, literal). */
  | "valor_nao_aceito"
  /** Formato errado (url, e-mail, uuid, data, expressão). */
  | "formato_invalido"
  /** Campo que o schema não conhece (schema estrito). */
  | "campo_desconhecido"
  /** Reprovou numa regra própria do schema (refine/custom). */
  | "valor_invalido";

/** Uma linha da lista `fields`. */
export interface ErroDeCampo {
  /** Caminho do campo, como o cliente mandou: `config.keywords[0]`. */
  field: string;
  code: CodigoDeCampo;
  /** Texto curto em PT-BR. Nunca contém o valor recebido. */
  message: string;
}

/** Corpo único da resposta 422. */
export interface CorpoErroValidacao {
  error: string;
  code: string;
  correlation_id: string;
  fields: ErroDeCampo[];
}

/**
 * Issue do zod, na forma mínima que o mapeamento usa. Os campos extras mudam
 * entre zod 3 e 4 e por isso entram como `unknown`, lidos com guarda.
 */
export interface IssueDeSchema {
  code?: string;
  path?: ReadonlyArray<string | number>;
  message?: string;
  [extra: string]: unknown;
}

/** Erro de validação na forma mínima: só a lista de issues. */
export interface ErroDeSchema {
  issues?: ReadonlyArray<IssueDeSchema>;
}

/**
 * Qualquer schema com `safeParse` — zod 3, zod 4 ou um dublê de teste. Tipado
 * estruturalmente de propósito: este módulo não depende da biblioteca.
 */
export interface SchemaComSafeParse<T> {
  safeParse(
    valor: unknown,
  ): { success: true; data: T } | { success: false; error: ErroDeSchema };
}

/** Caminho do campo em notação de cliente. Raiz vira `(corpo)`. */
export function caminhoDoCampo(path?: ReadonlyArray<string | number>): string {
  if (!path || path.length === 0) return "(corpo)";
  let saida = "";
  for (const parte of path) {
    if (typeof parte === "number") saida += `[${parte}]`;
    else if (saida === "") saida = parte;
    else saida += `.${parte}`;
  }
  return saida === "" ? "(corpo)" : saida;
}

function texto(valor: unknown): string | undefined {
  return typeof valor === "string" && valor !== "" ? valor : undefined;
}

function numero(valor: unknown): number | undefined {
  if (typeof valor === "number" && Number.isFinite(valor)) return valor;
  // zod usa bigint em limites de BigInt.
  if (typeof valor === "bigint") return Number(valor);
  return undefined;
}

/**
 * Valor que estava no caminho da issue, dentro do corpo recebido.
 *
 * Existe porque NENHUMA das duas versões do zod marca "campo ausente" de forma
 * confiável: medido em 2026-12-25 com zod 3.23.8 e 4.6.7, a issue de campo
 * faltando traz `received: "undefined"` (zod 3) ou nada (zod 4) — e, nas duas,
 * um `message`/`required_error` próprio no schema apaga até esse sinal. Olhar o
 * corpo recebido é determinístico e não depende da versão.
 */
export function valorNoCaminho(
  raiz: unknown,
  path?: ReadonlyArray<string | number>,
): { existe: boolean; valor: unknown } {
  if (!path || path.length === 0)
    return { existe: raiz !== undefined, valor: raiz };
  let atual: unknown = raiz;
  for (const parte of path) {
    if (atual === null || atual === undefined)
      return { existe: false, valor: undefined };
    if (typeof parte === "number") {
      if (!Array.isArray(atual) || parte >= atual.length)
        return { existe: false, valor: undefined };
      atual = atual[parte];
      continue;
    }
    if (typeof atual !== "object" || Array.isArray(atual))
      return { existe: false, valor: undefined };
    const obj = atual as Record<string, unknown>;
    if (!(parte in obj)) return { existe: false, valor: undefined };
    atual = obj[parte];
  }
  return { existe: atual !== undefined, valor: atual };
}

/**
 * `true` quando a issue de tipo é, na verdade, campo ausente.
 *
 * Com o corpo recebido em mãos (`bruto`), a resposta é exata: o campo não está
 * lá. Sem ele, cai na heurística dos sinais da issue — serve a quem chama
 * `camposDoSchema` só com o erro.
 */
/** Marca "nenhum corpo informado". `undefined` não serve: é um corpo válido. */
export const SEM_CORPO: unique symbol = Symbol("sem-corpo");

function ausente(issue: IssueDeSchema, bruto: unknown): boolean {
  if (bruto !== SEM_CORPO) return !valorNoCaminho(bruto, issue.path).existe;
  if (issue.received === "undefined") return true;
  if ("input" in issue && issue.input === undefined) return true;
  return (
    issue.received === undefined &&
    /received undefined|required|obrigat/i.test(issue.message ?? "")
  );
}

/**
 * Código do campo a partir da issue. Cobre o vocabulário do zod 3
 * (`invalid_enum_value`, `invalid_string`) e o do zod 4 (`invalid_value`,
 * `invalid_format`) — o repositório roda os dois: 3.23.8 por URL nas edge
 * functions, 4.x no `package.json` do front.
 */
export function codigoDaFalha(
  issue: IssueDeSchema,
  bruto: unknown = SEM_CORPO,
): CodigoDeCampo {
  switch (issue.code) {
    case "invalid_type":
      return ausente(issue, bruto) ? "campo_obrigatorio" : "tipo_invalido";
    case "too_small": {
      // Mínimo 1 em texto ou lista é "não pode ser vazio" — a falha mais comum
      // e a que o front precisa distinguir de "curto demais".
      const origem = texto(issue.origin) ?? texto(issue.type);
      const minimo = numero(issue.minimum);
      if (
        (origem === "string" || origem === "array" || origem === "set") &&
        minimo === 1
      ) {
        return "valor_vazio";
      }
      return "fora_do_intervalo";
    }
    case "too_big":
    case "not_multiple_of":
      return "fora_do_intervalo";
    case "invalid_enum_value": // zod 3
    case "invalid_literal": // zod 3
    case "invalid_value": // zod 4
      return "valor_nao_aceito";
    case "invalid_string": // zod 3
    case "invalid_format": // zod 4
    case "invalid_date":
      return "formato_invalido";
    case "unrecognized_keys":
      return "campo_desconhecido";
    case "invalid_union_discriminator":
      // União discriminada sem o discriminador é campo obrigatório ausente, não
      // "tipo inválido": o cliente não mandou o campo que escolhe o formato.
      return ausente(issue, bruto) ? "campo_obrigatorio" : "tipo_invalido";
    case "invalid_union":
    case "invalid_intersection_types":
      return "tipo_invalido";
    default:
      return "valor_invalido";
  }
}

/** Lista de aceitos, truncada. Vem do SCHEMA, nunca do valor recebido. */
function aceitos(issue: IssueDeSchema): string[] {
  const bruto = Array.isArray(issue.options)
    ? issue.options
    : Array.isArray(issue.values)
      ? issue.values
      : undefined;
  if (!bruto) {
    // `invalid_literal` do zod 3 traz um valor só, em `expected`.
    const unico = issue.expected;
    if (
      typeof unico === "string" ||
      typeof unico === "number" ||
      typeof unico === "boolean"
    ) {
      return [String(unico)];
    }
    return [];
  }
  return bruto
    .filter((v) => v !== null && typeof v !== "object")
    .slice(0, 12)
    .map((v) => String(v));
}

/**
 * Texto do campo em PT-BR. Descreve o que o schema ESPERA; nunca o que veio.
 *
 * Mensagem própria do schema (`refine`/`custom`) é escrita por nós e vale mais
 * que a genérica, então passa — truncada, para um refine descuidado não virar
 * um corpo de resposta de 4 KB.
 */
export function mensagemDaFalha(
  issue: IssueDeSchema,
  codigo: CodigoDeCampo,
): string {
  switch (codigo) {
    case "campo_obrigatorio":
      return "Campo obrigatório ausente.";
    case "tipo_invalido": {
      const esperado = texto(issue.expected);
      return esperado
        ? `Tipo inválido: esperado ${esperado}.`
        : "Tipo inválido.";
    }
    case "valor_vazio":
      return "Valor vazio não é aceito.";
    case "fora_do_intervalo": {
      const min = numero(issue.minimum);
      const max = numero(issue.maximum);
      if (min !== undefined)
        return `Valor abaixo do mínimo permitido (${min}).`;
      if (max !== undefined) return `Valor acima do máximo permitido (${max}).`;
      return "Valor fora do intervalo permitido.";
    }
    case "valor_nao_aceito": {
      const lista = aceitos(issue);
      return lista.length
        ? `Valor não aceito. Aceitos: ${lista.join(", ")}.`
        : "Valor não aceito.";
    }
    case "formato_invalido": {
      const formato = texto(issue.validation) ?? texto(issue.format);
      return formato ? `Formato inválido (${formato}).` : "Formato inválido.";
    }
    case "campo_desconhecido":
      return "Campo não reconhecido.";
    case "valor_invalido": {
      const propria = texto(issue.message);
      return propria ? propria.slice(0, 200) : "Valor inválido.";
    }
  }
}

/**
 * Issues do schema → lista `fields`.
 *
 * `unrecognized_keys` vira uma linha POR chave: a issue do zod junta todas num
 * `keys: [...]` e o cliente precisa saber qual campo tirar.
 *
 * Duplicata (mesmo campo com o mesmo código) é removida — união de schemas
 * emite a mesma falha uma vez por ramo e o cliente leria três vezes "campo
 * obrigatório ausente" para o mesmo campo.
 */
export function camposDoSchema(
  erro: ErroDeSchema | undefined | null,
  bruto: unknown = SEM_CORPO,
): ErroDeCampo[] {
  const issues = erro?.issues;
  if (!Array.isArray(issues) || issues.length === 0) {
    return [
      {
        field: "(corpo)",
        code: "valor_invalido",
        message: "Corpo inválido.",
      },
    ];
  }
  const saida: ErroDeCampo[] = [];
  const vistos = new Set<string>();
  for (const issue of issues) {
    const codigo = codigoDaFalha(issue, bruto);
    const base = caminhoDoCampo(issue.path);
    const campos =
      codigo === "campo_desconhecido" && Array.isArray(issue.keys)
        ? (issue.keys as unknown[]).map((k) =>
            base === "(corpo)" ? String(k) : `${base}.${String(k)}`,
          )
        : [base];
    for (const field of campos) {
      const chave = `${field}\u0000${codigo}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      saida.push({
        field,
        code: codigo,
        message: mensagemDaFalha(issue, codigo),
      });
      if (saida.length >= MAX_CAMPOS) return saida;
    }
  }
  return saida;
}

/** Monta só o corpo 422, para quem já tem o `Response` pronto. */
export function corpoDeValidacao(
  fields: ErroDeCampo[],
  correlacao: string,
  mensagem = MENSAGEM_VALIDACAO,
): CorpoErroValidacao {
  return {
    error: mensagem,
    code: CODIGO_VALIDACAO,
    correlation_id: correlacao,
    fields,
  };
}

export interface OpcoesRespostaValidacao {
  /** Campos que reprovaram. Lista vazia é defeito: 422 sem campo não informa nada. */
  fields: ErroDeCampo[];
  headers?: Record<string, string>;
  correlacao?: string;
  /** Nome da função, para achar a linha no log. */
  escopo?: string;
  /** Texto exibível, se o padrão não servir. */
  mensagem?: string;
  /**
   * E503: requisição que falhou. Quando vem, a falha de validação também cai no
   * painel (`client_error_reports`) com o status certo, amarrada pelo mesmo id.
   */
  req?: Request | null;
}

/** Resposta 422 no formato único, com a correlação no corpo e no cabeçalho. */
export function respostaDeValidacao(opcoes: OpcoesRespostaValidacao): Response {
  const correlacao = opcoes.correlacao ?? novaCorrelacao();
  const fields = opcoes.fields.length
    ? opcoes.fields.slice(0, MAX_CAMPOS)
    : [
        {
          field: "(corpo)",
          code: "valor_invalido" as const,
          message: "Corpo inválido.",
        },
      ];
  // O log guarda só NOME e CÓDIGO dos campos — nunca o valor recebido.
  registrarErroInterno({
    escopo: opcoes.escopo,
    correlacao,
    codigo: CODIGO_VALIDACAO,
    detalheInterno: fields.map((c) => `${c.field}:${c.code}`).join(","),
    req: opcoes.req,
    codigoHttp: STATUS_VALIDACAO,
  });
  return new Response(
    JSON.stringify(corpoDeValidacao(fields, correlacao, opcoes.mensagem)),
    {
      status: STATUS_VALIDACAO,
      headers: {
        ...(opcoes.headers ?? {}),
        "Content-Type": "application/json",
        [CABECALHO_CORRELACAO]: correlacao,
      },
    },
  );
}

/**
 * Corpo que não é JSON: 400, no mesmo formato, com `fields` vazio de campo
 * identificável — porque não há campo. Ver a decisão (1) no topo do arquivo.
 */
export function respostaJsonInvalido(
  opcoes: {
    headers?: Record<string, string>;
    correlacao?: string;
    escopo?: string;
    /** E503: idem a `respostaDeValidacao` — falha também vai ao painel. */
    req?: Request | null;
  } = {},
): Response {
  const correlacao = opcoes.correlacao ?? novaCorrelacao();
  registrarErroInterno({
    escopo: opcoes.escopo,
    correlacao,
    codigo: CODIGO_JSON_INVALIDO,
    req: opcoes.req,
    codigoHttp: 400,
  });
  return new Response(
    JSON.stringify({
      error: "Corpo da requisição não é JSON válido.",
      code: CODIGO_JSON_INVALIDO,
      correlation_id: correlacao,
      fields: [] as ErroDeCampo[],
    }),
    {
      status: 400,
      headers: {
        ...(opcoes.headers ?? {}),
        "Content-Type": "application/json",
        [CABECALHO_CORRELACAO]: correlacao,
      },
    },
  );
}

/** Resultado de `validarCorpo`: ou os dados já tipados, ou a resposta pronta. */
export type ResultadoValidacao<T> =
  { ok: true; dados: T } | { ok: false; resposta: Response };

export interface OpcoesValidarCorpo {
  headers?: Record<string, string>;
  escopo?: string;
  correlacao?: string;
  /**
   * Corpo ausente vira `{}` em vez de 400. Serve para endpoint cujos campos são
   * todos opcionais (`POST` sem corpo é chamada válida). Padrão: `false`.
   */
  corpoVazioComoObjeto?: boolean;
  /**
   * E503: a requisição. `validarCorpo` já a tem e a repassa sozinho; só
   * `validarValor` precisa que quem chama passe a Request, para o log e o
   * painel ficarem com o id certo (e com a marca de teste, se houver).
   */
  req?: Request | null;
}

/**
 * Lê o corpo, valida contra o schema e devolve os dados ou a resposta de erro.
 *
 * ```ts
 * const r = await validarCorpo(req, BodySchema, { escopo: "web-scrape-enqueue", headers: corsPara(req) });
 * if (!r.ok) return r.resposta;
 * const body = r.dados;
 * ```
 */
export async function validarCorpo<T>(
  req: Request,
  schema: SchemaComSafeParse<T>,
  opcoes: OpcoesValidarCorpo = {},
): Promise<ResultadoValidacao<T>> {
  let bruto: unknown;
  try {
    const cru = await req.text();
    if (cru.trim() === "") {
      if (!opcoes.corpoVazioComoObjeto) {
        return {
          ok: false,
          resposta: respostaJsonInvalido({ ...opcoes, req: req }),
        };
      }
      bruto = {};
    } else {
      bruto = JSON.parse(cru);
    }
  } catch {
    return { ok: false, resposta: respostaJsonInvalido({ ...opcoes, req: req }) };
  }
  // E503: a requisição segue para a resposta, para a falha de validação levar a
  // marca de tráfego de teste (`x-test`) e o rastreio ao painel.
  return validarValor(bruto, schema, { ...opcoes, req: opcoes.req ?? req });
}

/** Mesma validação, para quem já tem o valor (query string, corpo já lido). */
export function validarValor<T>(
  valor: unknown,
  schema: SchemaComSafeParse<T>,
  opcoes: OpcoesValidarCorpo = {},
): ResultadoValidacao<T> {
  const r = schema.safeParse(valor);
  if (r.success) return { ok: true, dados: r.data };
  return {
    ok: false,
    resposta: respostaDeValidacao({
      fields: camposDoSchema(r.error, valor),
      headers: opcoes.headers,
      escopo: opcoes.escopo,
      correlacao: opcoes.correlacao,
      req: opcoes.req,
    }),
  };
}
