// Formato único da resposta 422 e mapeamento de falha de schema para campo.
//
// Os casos rodam contra as DUAS versões do zod que o repositório usa — 3.23.8
// (URL, nas edge functions) e 4.6.7 (`package.json`, front) — porque o
// vocabulário de issue mudou entre elas (`invalid_enum_value` virou
// `invalid_value`, `invalid_string` virou `invalid_format`) e o mapeamento
// precisa dar o MESMO código de campo nas duas. Sem isto, migrar a versão do
// zod mudaria o contrato público sem ninguém perceber.
import { describe, expect, it, vi, afterEach } from "vitest";
import { z as z4 } from "zod";
import { z as z3 } from "zod/v3";
import {
  camposDoSchema,
  caminhoDoCampo,
  CODIGO_JSON_INVALIDO,
  CODIGO_VALIDACAO,
  codigoDaFalha,
  corpoDeValidacao,
  MAX_CAMPOS,
  respostaDeValidacao,
  respostaJsonInvalido,
  STATUS_VALIDACAO,
  validarCorpo,
  validarValor,
  valorNoCaminho,
} from "../contrato.ts";
import { CABECALHO_CORRELACAO, ehRequisicaoDeTeste } from "../erro-resposta.ts";

afterEach(() => vi.restoreAllMocks());

/** Silencia o `console.error` do registro de log, que todo caminho de erro usa. */
function semLog() {
  return vi.spyOn(console, "error").mockImplementation(() => {});
}

function pedido(corpo: unknown, cru?: string): Request {
  return new Request("https://exemplo.test/f", {
    method: "POST",
    body: cru !== undefined ? cru : JSON.stringify(corpo),
    headers: { "Content-Type": "application/json" },
  });
}

/** O mesmo schema nas duas versões, para o par de casos. */
const esquemas = {
  v3: z3
    .object({
      nome: z3.string().min(1).max(10),
      quantidade: z3.number().int().min(1).max(5),
      tipo: z3.enum(["a", "b"]),
      site: z3.string().url(),
      itens: z3.array(z3.string()).min(1),
      opcional: z3.string().optional(),
    })
    .strict(),
  v4: z4
    .object({
      nome: z4.string().min(1).max(10),
      quantidade: z4.number().int().min(1).max(5),
      tipo: z4.enum(["a", "b"]),
      site: z4.string().url(),
      itens: z4.array(z4.string()).min(1),
      opcional: z4.string().optional(),
    })
    .strict(),
};

const VALIDO = {
  nome: "ok",
  quantidade: 2,
  tipo: "a",
  site: "https://exemplo.test",
  itens: ["x"],
};

/** Código de campo por nome, para asserção legível. */
function porCampo(
  fields: Array<{ field: string; code: string }>,
): Record<string, string> {
  const m: Record<string, string> = {};
  for (const f of fields) m[f.field] = f.code;
  return m;
}

describe("caminhoDoCampo", () => {
  it.each([
    [[], "(corpo)"],
    [["url"], "url"],
    [["config", "keywords"], "config.keywords"],
    [["itens", 0], "itens[0]"],
    [["config", "keywords", 2, "nome"], "config.keywords[2].nome"],
    [[0], "[0]"],
  ])("%j vira %s", (path, esperado) => {
    expect(caminhoDoCampo(path as Array<string | number>)).toBe(esperado);
  });
});

describe("valorNoCaminho", () => {
  it("acha chave presente mesmo com valor falso", () => {
    expect(valorNoCaminho({ a: 0 }, ["a"])).toEqual({ existe: true, valor: 0 });
    expect(valorNoCaminho({ a: "" }, ["a"])).toEqual({
      existe: true,
      valor: "",
    });
    expect(valorNoCaminho({ a: null }, ["a"])).toEqual({
      existe: true,
      valor: null,
    });
  });
  it("distingue ausente de presente-com-undefined", () => {
    expect(valorNoCaminho({}, ["a"]).existe).toBe(false);
    expect(valorNoCaminho({ a: undefined }, ["a"]).existe).toBe(false);
  });
  it("percorre lista e objeto aninhados", () => {
    const raiz = { c: { k: ["x", "y"] } };
    expect(valorNoCaminho(raiz, ["c", "k", 1])).toEqual({
      existe: true,
      valor: "y",
    });
    expect(valorNoCaminho(raiz, ["c", "k", 9]).existe).toBe(false);
    expect(valorNoCaminho(raiz, ["c", "z"]).existe).toBe(false);
  });
});

describe.each([
  ["zod 3", esquemas.v3],
  ["zod 4", esquemas.v4],
] as const)("mapeamento de falha (%s)", (_nome, schema) => {
  it("payload válido passa e devolve os dados", () => {
    const r = validarValor(VALIDO, schema as never);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.dados).toMatchObject({ nome: "ok", quantidade: 2 });
  });

  it("campo ausente vira campo_obrigatorio", () => {
    const r = schema.safeParse({ ...VALIDO, nome: undefined });
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(
      porCampo(camposDoSchema(r.error, { ...VALIDO, nome: undefined })),
    ).toMatchObject({
      nome: "campo_obrigatorio",
    });
  });

  it("campo ausente com mensagem própria no schema ainda é campo_obrigatorio", () => {
    // Regressão: medido em 2026-12-25, `message`/`required_error` próprio
    // apaga o sinal de "ausente" na issue das duas versões. Só olhar o corpo
    // recebido resolve.
    const comMensagem = (
      schema === esquemas.v3
        ? z3.object({ nome: z3.string({ required_error: "Informe o nome" }) })
        : z4.object({ nome: z4.string({ message: "Informe o nome" }) })
    ) as never;
    const r = (comMensagem as typeof esquemas.v4).safeParse({});
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(porCampo(camposDoSchema(r.error, {}))).toEqual({
      nome: "campo_obrigatorio",
    });
  });

  it("tipo errado vira tipo_invalido, não campo_obrigatorio", () => {
    const corpo = { ...VALIDO, quantidade: "dois" };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    const campos = camposDoSchema(r.error, corpo);
    expect(porCampo(campos)).toMatchObject({ quantidade: "tipo_invalido" });
    expect(campos.find((c) => c.field === "quantidade")?.message).toContain(
      "number",
    );
  });

  it("null explícito é tipo_invalido (o cliente mandou algo)", () => {
    const corpo = { ...VALIDO, nome: null };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    expect(porCampo(camposDoSchema(r.error, corpo))).toMatchObject({
      nome: "tipo_invalido",
    });
  });

  it("texto vazio vira valor_vazio", () => {
    const corpo = { ...VALIDO, nome: "" };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    expect(porCampo(camposDoSchema(r.error, corpo))).toMatchObject({
      nome: "valor_vazio",
    });
  });

  it("lista vazia vira valor_vazio", () => {
    const corpo = { ...VALIDO, itens: [] };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    expect(porCampo(camposDoSchema(r.error, corpo))).toMatchObject({
      itens: "valor_vazio",
    });
  });

  it("número fora da faixa vira fora_do_intervalo, com o limite na mensagem", () => {
    const corpo = { ...VALIDO, quantidade: 99 };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    const campos = camposDoSchema(r.error, corpo);
    expect(porCampo(campos)).toMatchObject({ quantidade: "fora_do_intervalo" });
    expect(campos.find((c) => c.field === "quantidade")?.message).toContain(
      "5",
    );
  });

  it("texto longo demais vira fora_do_intervalo", () => {
    const corpo = { ...VALIDO, nome: "x".repeat(50) };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    expect(porCampo(camposDoSchema(r.error, corpo))).toMatchObject({
      nome: "fora_do_intervalo",
    });
  });

  it("valor fora do enum vira valor_nao_aceito e lista os aceitos", () => {
    const corpo = { ...VALIDO, tipo: "z" };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    const campos = camposDoSchema(r.error, corpo);
    expect(porCampo(campos)).toMatchObject({ tipo: "valor_nao_aceito" });
    const msg = campos.find((c) => c.field === "tipo")?.message ?? "";
    expect(msg).toContain("a");
    expect(msg).toContain("b");
  });

  it("url malformada vira formato_invalido", () => {
    const corpo = { ...VALIDO, site: "nao-e-url" };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    expect(porCampo(camposDoSchema(r.error, corpo))).toMatchObject({
      site: "formato_invalido",
    });
  });

  it("campo desconhecido vira campo_desconhecido, um por chave", () => {
    const corpo = { ...VALIDO, extra1: 1, extra2: 2 };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    const campos = camposDoSchema(r.error, corpo);
    expect(porCampo(campos)).toMatchObject({
      extra1: "campo_desconhecido",
      extra2: "campo_desconhecido",
    });
  });

  it("item errado dentro de lista aponta o índice", () => {
    const corpo = { ...VALIDO, itens: ["ok", 7] };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    expect(porCampo(camposDoSchema(r.error, corpo))).toMatchObject({
      "itens[1]": "tipo_invalido",
    });
  });

  it("corpo que não é objeto aponta a raiz", () => {
    const r = schema.safeParse("texto solto");
    if (r.success) throw new Error("deveria reprovar");
    expect(porCampo(camposDoSchema(r.error, "texto solto"))).toMatchObject({
      "(corpo)": "tipo_invalido",
    });
  });

  it("vários campos errados saem todos de uma vez", () => {
    const corpo = { quantidade: "x", tipo: "z", site: "nope", itens: [] };
    const r = schema.safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    const campos = porCampo(camposDoSchema(r.error, corpo));
    expect(campos).toMatchObject({
      nome: "campo_obrigatorio",
      quantidade: "tipo_invalido",
      tipo: "valor_nao_aceito",
      site: "formato_invalido",
      itens: "valor_vazio",
    });
  });

  it("regra própria (refine) vira valor_invalido com a mensagem do schema", () => {
    const comRefine = (
      schema === esquemas.v3
        ? z3.object({ a: z3.string() }).refine((v) => v.a === "ok", {
            message: "a precisa ser ok",
            path: ["a"],
          })
        : z4.object({ a: z4.string() }).refine((v) => v.a === "ok", {
            message: "a precisa ser ok",
            path: ["a"],
          })
    ) as never;
    const corpo = { a: "nao" };
    const r = (comRefine as typeof esquemas.v4).safeParse(corpo);
    if (r.success) throw new Error("deveria reprovar");
    const campos = camposDoSchema(r.error, corpo);
    expect(campos).toEqual([
      { field: "a", code: "valor_invalido", message: "a precisa ser ok" },
    ]);
  });
});

describe("camposDoSchema — bordas", () => {
  it("erro sem issues ainda devolve um campo, nunca lista vazia", () => {
    expect(camposDoSchema({ issues: [] })).toEqual([
      { field: "(corpo)", code: "valor_invalido", message: "Corpo inválido." },
    ]);
    expect(camposDoSchema(undefined)).toHaveLength(1);
    expect(camposDoSchema(null)).toHaveLength(1);
  });

  it("não repete o mesmo campo com o mesmo código", () => {
    const campos = camposDoSchema({
      issues: [
        {
          code: "invalid_type",
          path: ["a"],
          expected: "string",
          received: "undefined",
        },
        {
          code: "invalid_type",
          path: ["a"],
          expected: "string",
          received: "undefined",
        },
      ],
    });
    expect(campos).toHaveLength(1);
  });

  it("corta em MAX_CAMPOS", () => {
    const issues = Array.from({ length: MAX_CAMPOS + 20 }, (_, i) => ({
      code: "invalid_type",
      path: [`campo${i}`],
      expected: "string",
      received: "undefined",
    }));
    expect(camposDoSchema({ issues })).toHaveLength(MAX_CAMPOS);
  });

  it("issue de código desconhecido não quebra: vira valor_invalido", () => {
    expect(codigoDaFalha({ code: "codigo_que_nao_existe" })).toBe(
      "valor_invalido",
    );
    expect(codigoDaFalha({})).toBe("valor_invalido");
  });

  it("sem o corpo recebido, ainda classifica ausência pelos sinais da issue", () => {
    expect(
      codigoDaFalha({
        code: "invalid_type",
        received: "undefined",
        path: ["a"],
      }),
    ).toBe("campo_obrigatorio");
    expect(
      codigoDaFalha({ code: "invalid_type", received: "string", path: ["a"] }),
    ).toBe("tipo_invalido");
  });
});

describe("respostaDeValidacao", () => {
  it("responde 422 com error, code, correlation_id e fields", async () => {
    semLog();
    const res = respostaDeValidacao({
      fields: [
        {
          field: "url",
          code: "campo_obrigatorio",
          message: "Campo obrigatório ausente.",
        },
      ],
      escopo: "teste",
    });
    expect(res.status).toBe(STATUS_VALIDACAO);
    expect(res.headers.get("Content-Type")).toBe("application/json");
    const corpo = await res.json();
    expect(Object.keys(corpo).sort()).toEqual([
      "code",
      "correlation_id",
      "error",
      "fields",
    ]);
    expect(corpo.code).toBe(CODIGO_VALIDACAO);
    expect(corpo.fields).toEqual([
      {
        field: "url",
        code: "campo_obrigatorio",
        message: "Campo obrigatório ausente.",
      },
    ]);
    expect(corpo.correlation_id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("repete a correlação no cabeçalho", async () => {
    semLog();
    const res = respostaDeValidacao({ fields: [], correlacao: "corr-1" });
    expect(res.headers.get(CABECALHO_CORRELACAO)).toBe("corr-1");
    expect((await res.json()).correlation_id).toBe("corr-1");
  });

  it("lista vazia não produz 422 sem informação", async () => {
    semLog();
    const corpo = await respostaDeValidacao({ fields: [] }).json();
    expect(corpo.fields).toHaveLength(1);
  });

  it("preserva os cabeçalhos recebidos (CORS)", () => {
    semLog();
    const res = respostaDeValidacao({
      fields: [],
      headers: { "Access-Control-Allow-Origin": "https://app.test" },
    });
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://app.test",
    );
  });

  it("o log leva nome e código do campo, nunca o valor recebido", () => {
    const spy = semLog();
    respostaDeValidacao({
      fields: [
        {
          field: "email",
          code: "formato_invalido",
          message: "Formato inválido (email).",
        },
      ],
      escopo: "f",
    });
    const linha = String(spy.mock.calls[0]?.[0] ?? "");
    expect(linha).toContain("email:formato_invalido");
    expect(linha).toContain(CODIGO_VALIDACAO);
  });

  it("corpoDeValidacao monta o corpo sem Response", () => {
    expect(corpoDeValidacao([], "c1")).toEqual({
      error: "Dados inválidos.",
      code: CODIGO_VALIDACAO,
      correlation_id: "c1",
      fields: [],
    });
  });
});

describe("validarCorpo", () => {
  it("corpo válido devolve os dados tipados", async () => {
    const r = await validarCorpo(pedido(VALIDO), esquemas.v3 as never);
    expect(r.ok).toBe(true);
  });

  it("corpo inválido devolve 422 no formato único", async () => {
    semLog();
    const r = await validarCorpo(
      pedido({ ...VALIDO, tipo: "z" }),
      esquemas.v3 as never,
      {
        escopo: "f",
      },
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.resposta.status).toBe(422);
    const corpo = await r.resposta.json();
    expect(corpo.code).toBe(CODIGO_VALIDACAO);
    expect(corpo.fields[0]).toMatchObject({
      field: "tipo",
      code: "valor_nao_aceito",
    });
  });

  it("JSON quebrado é 400 json_invalido, não 422 — não há campo a apontar", async () => {
    semLog();
    const r = await validarCorpo(
      pedido(null, "{isto nao e json"),
      esquemas.v3 as never,
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.resposta.status).toBe(400);
    const corpo = await r.resposta.json();
    expect(corpo.code).toBe(CODIGO_JSON_INVALIDO);
    expect(corpo.fields).toEqual([]);
    expect(corpo).toHaveProperty("correlation_id");
  });

  it("corpo ausente é 400 por padrão", async () => {
    semLog();
    const r = await validarCorpo(pedido(null, ""), esquemas.v3 as never);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.resposta.status).toBe(400);
  });

  it("corpo ausente vira {} quando o endpoint aceita isso", async () => {
    semLog();
    const schema = z3.object({ limite: z3.number().default(10) });
    const r = await validarCorpo(pedido(null, ""), schema as never, {
      corpoVazioComoObjeto: true,
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.dados).toEqual({ limite: 10 });
  });

  it("respostaJsonInvalido mantém o mesmo conjunto de chaves do 422", async () => {
    semLog();
    const corpo = await respostaJsonInvalido({ escopo: "f" }).json();
    expect(Object.keys(corpo).sort()).toEqual([
      "code",
      "correlation_id",
      "error",
      "fields",
    ]);
  });
});


// E503: a marca de tráfego de teste só vale para os valores combinados e nunca
// muda o resultado da validação — é lida no log, depois de tudo.
describe("E503: marca de tráfego de teste (x-test)", () => {
  const marcar = (valor?: string, extra: Record<string, string> = {}) =>
    new Request("https://exemplo.test/f", {
      method: "POST",
      headers: { ...(valor === undefined ? {} : { "x-test": valor }), ...extra },
    });

  it("liga com 1, true e sim, sem diferenciar maiúsculas", () => {
    for (const v of ["1", "true", "TRUE", "sim", " Sim "]) {
      expect(ehRequisicaoDeTeste(marcar(v))).toBe(true);
    }
  });

  it("não liga sem a marca, com 0 ou com qualquer outro valor", () => {
    for (const v of [undefined, "", "0", "false", "nao", "2"]) {
      expect(ehRequisicaoDeTeste(marcar(v))).toBe(false);
    }
    expect(ehRequisicaoDeTeste(null)).toBe(false);
  });

  it("a marca não dispensa a validação: corpo inválido marcado continua 422", async () => {
    semLog();
    const req = new Request("https://exemplo.test/f", {
      method: "POST",
      body: JSON.stringify({ nome: "" }),
      headers: { "Content-Type": "application/json", "x-test": "1" },
    });
    const r = await validarCorpo(req, z3.object({ nome: z3.string().min(1) }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.resposta.status).toBe(STATUS_VALIDACAO);
  });

  it("a linha de log sai com teste: true quando marcada e sem a chave quando não", () => {
    const log = semLog();
    const req = (headers: Record<string, string>) =>
      new Request("https://exemplo.test/f", { method: "POST", headers });
    respostaJsonInvalido({ req: req({ "x-test": "1" }) });
    respostaJsonInvalido({ req: req({}) });
    const linhas = log.mock.calls.map((c) => JSON.parse(String(c[0])));
    expect(linhas[0]).toMatchObject({ code: CODIGO_JSON_INVALIDO, teste: true });
    expect("teste" in linhas[1]).toBe(false);
  });
});
