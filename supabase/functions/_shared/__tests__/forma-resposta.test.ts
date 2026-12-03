// Teste da conferência de forma das respostas de provedor externo
// (etapa 176 de docs/qa/04-PLANO.md, achado G18-3).
import { describe, it, expect } from "vitest";
import {
  exigirLista,
  exigirObjeto,
  exigirPrimeiroPresente,
  exigirTexto,
  exigirUmDe,
  RespostaInesperadaError,
  resumoSeguro,
  textoOpcional,
} from "../forma-resposta.ts";

describe("resumoSeguro — só tipo e chaves, nunca valores", () => {
  it("não expõe valores do fornecedor", () => {
    const resumo = resumoSeguro({ email: "alvo@empresa.com", token: "segredo-123" });
    expect(resumo).toBe("object{email, token}");
    expect(resumo).not.toContain("alvo@empresa.com");
    expect(resumo).not.toContain("segredo-123");
  });

  it("descreve lista, nulo e primitivo", () => {
    expect(resumoSeguro([1, 2, 3])).toBe("array(3)");
    expect(resumoSeguro(null)).toBe("null");
    expect(resumoSeguro("texto")).toBe("string");
    expect(resumoSeguro(7)).toBe("number");
    expect(resumoSeguro(undefined)).toBe("undefined");
  });

  it("corta a lista de chaves longa", () => {
    const grande: Record<string, number> = {};
    for (let i = 0; i < 30; i++) grande[`c${i}`] = i;
    expect(resumoSeguro(grande, 3)).toBe("object{c0, c1, c2, …}");
  });
});

describe("exigirObjeto / exigirLista", () => {
  it("passa o objeto adiante", () => {
    expect(exigirObjeto({ a: 1 }, "apify", "run")).toEqual({ a: 1 });
  });

  it("falha explicitamente com nulo, lista ou primitivo", () => {
    for (const ruim of [null, undefined, [1], "x", 3]) {
      expect(() => exigirObjeto(ruim, "apify", "run")).toThrow(RespostaInesperadaError);
    }
  });

  it("exigirLista recusa objeto de erro no lugar da lista", () => {
    expect(() => exigirLista({ error: "quota" }, "apify", "getDatasetItems"))
      .toThrow(RespostaInesperadaError);
    expect(exigirLista([], "apify", "getDatasetItems")).toEqual([]);
  });

  it("a mensagem identifica fornecedor, operação e o que veio", () => {
    try {
      exigirLista({ error: "quota" }, "apify", "getDatasetItems");
      throw new Error("devia ter falhado");
    } catch (err) {
      const e = err as RespostaInesperadaError;
      expect(e.name).toBe("RespostaInesperadaError");
      expect(e.fornecedor).toBe("apify");
      expect(e.operacao).toBe("getDatasetItems");
      expect(e.message).toContain("object{error}");
      expect(e.message).not.toContain("quota");
    }
  });
});

describe("exigirTexto / textoOpcional", () => {
  it("aceita texto preenchido", () => {
    expect(exigirTexto({ id: "run_1" }, "id", "apify", "run")).toBe("run_1");
  });

  it("recusa ausente, vazio e não-texto — o caso do `as` que virava undefined", () => {
    expect(() => exigirTexto({}, "id", "apify", "run")).toThrow(RespostaInesperadaError);
    expect(() => exigirTexto({ id: "   " }, "id", "apify", "run")).toThrow(RespostaInesperadaError);
    expect(() => exigirTexto({ id: 12 }, "id", "apify", "run")).toThrow(RespostaInesperadaError);
  });

  it("textoOpcional devolve null em vez de falhar", () => {
    expect(textoOpcional({ finishedAt: null }, "finishedAt")).toBeNull();
    expect(textoOpcional({}, "finishedAt")).toBeNull();
    expect(textoOpcional({ finishedAt: "2026-01-01" }, "finishedAt")).toBe("2026-01-01");
  });
});

describe("exigirUmDe", () => {
  const STATUS = ["READY", "SUCCEEDED", "FAILED"] as const;

  it("aceita valor conhecido", () => {
    expect(exigirUmDe({ status: "SUCCEEDED" }, "status", STATUS, "apify", "run")).toBe("SUCCEEDED");
  });

  it("para o fluxo num estado novo do fornecedor", () => {
    expect(() => exigirUmDe({ status: "PAUSED" }, "status", STATUS, "apify", "run"))
      .toThrow(RespostaInesperadaError);
  });
});

describe("exigirPrimeiroPresente", () => {
  it("aceita qualquer uma das grafias do identificador", () => {
    expect(exigirPrimeiroPresente({ ID: "42" }, ["id", "ID"], "gmaps", "create")).toBe("42");
    expect(exigirPrimeiroPresente({ id: 7 }, ["id", "ID"], "gmaps", "create")).toBe("7");
  });

  it("falha quando nenhuma vem — em vez de seguir com nulo pelo caminho pago", () => {
    expect(() => exigirPrimeiroPresente({ outro: 1 }, ["id", "ID"], "gmaps", "create"))
      .toThrow(RespostaInesperadaError);
    expect(() => exigirPrimeiroPresente({ id: "" }, ["id", "ID"], "gmaps", "create"))
      .toThrow(RespostaInesperadaError);
    expect(() => exigirPrimeiroPresente({ id: NaN }, ["id", "ID"], "gmaps", "create"))
      .toThrow(RespostaInesperadaError);
  });
});
