import { describe, it, expect } from "vitest";
import { conferirComSchema } from "../web-scrape/conferir-schema.ts";

// Mesmo formato do SCHEMA_PADRAO da tela (webScrapeExtract.ts).
const SCHEMA = {
  nome_empresa: "string",
  telefones: ["string"],
  emails: ["string"],
  endereco: "string",
  produtos_ou_servicos: ["string"],
};

describe("conferirComSchema (E076 / I05-F1)", () => {
  it("mantem so as chaves pedidas e devolve as fora do schema em descartados", () => {
    const r = conferirComSchema(
      {
        nome_empresa: "Acme",
        telefones: ["1199"],
        inventado: 123,
        outro: { x: 1 },
      },
      SCHEMA,
    );
    expect(r.mantidos).toEqual({ nome_empresa: "Acme", telefones: ["1199"] });
    expect(r.descartados).toEqual([
      {
        campo: "inventado",
        motivo: "fora_do_schema",
        esperado: "(campo não pedido)",
        recebido: "number",
      },
      {
        campo: "outro",
        motivo: "fora_do_schema",
        esperado: "(campo não pedido)",
        recebido: "object",
      },
    ]);
  });

  it("descarta campo pedido com tipo errado e informa o esperado", () => {
    const r = conferirComSchema(
      { nome_empresa: 42, emails: "nao-e-lista", endereco: null },
      SCHEMA,
    );
    expect(r.mantidos).toEqual({});
    expect(r.descartados).toContainEqual({
      campo: "nome_empresa",
      motivo: "tipo_errado",
      esperado: "string",
      recebido: "number",
    });
    expect(r.descartados).toContainEqual({
      campo: "emails",
      motivo: "tipo_errado",
      esperado: "array<string>",
      recebido: "string",
    });
    expect(r.descartados).toContainEqual({
      campo: "endereco",
      motivo: "tipo_errado",
      esperado: "string",
      recebido: "null",
    });
  });

  it("aceita campo pedido que a IA omitiu (nao aparece em mantidos nem em descartados)", () => {
    const r = conferirComSchema({ nome_empresa: "Acme" }, SCHEMA);
    expect(r.mantidos).toEqual({ nome_empresa: "Acme" });
    expect(r.descartados).toEqual([]);
  });

  it("schema com alternativas (ex.: string|number) aceita qualquer um deles", () => {
    const r = conferirComSchema(
      { codigo: 123, flag: true },
      { codigo: "string|number", flag: "boolean" },
    );
    expect(r.mantidos).toEqual({ codigo: 123, flag: true });
    expect(r.descartados).toEqual([]);
  });

  it("raiz que nao e objeto (IA devolveu lista ou texto) vira descarte unico", () => {
    const r = conferirComSchema(["a"], SCHEMA);
    expect(r.mantidos).toEqual({});
    expect(r.descartados).toHaveLength(1);
    expect(r.descartados[0].campo).toBe("(raiz)");
    expect(r.descartados[0].motivo).toBe("tipo_errado");
  });

  it("campo sem definicao de tipo aceita o valor tal qual", () => {
    const r = conferirComSchema({ solto: { a: 1 } }, { solto: {} });
    expect(r.mantidos).toEqual({ solto: { a: 1 } });
    expect(r.descartados).toEqual([]);
  });

  it("lista de string com item numero tambem e descartada? Nao: so confere o tipo array", () => {
    const r = conferirComSchema({ telefones: [11, "1199"] }, SCHEMA);
    expect(r.mantidos).toEqual({ telefones: [11, "1199"] });
  });
});
