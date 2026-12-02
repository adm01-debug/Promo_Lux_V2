// Teste do formato único de erro das edge functions (etapas 179 e 180 de
// docs/qa/04-PLANO.md, achados G22-7 e G22-6).
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  CABECALHO_CORRELACAO,
  corpoDeErro,
  detalheParaLog,
  novaCorrelacao,
  registrarErroInterno,
  respostaDeErro,
} from "../erro-resposta.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("respostaDeErro — formato único (etapa 179)", () => {
  it("devolve sempre error + code + correlation_id", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = respostaDeErro({
      status: 500,
      codigo: "consulta_falhou",
      mensagem: "Falha ao executar a consulta.",
    });
    expect(res.status).toBe(500);
    expect(res.headers.get("Content-Type")).toBe("application/json");
    const corpo = await res.json();
    expect(Object.keys(corpo).sort()).toEqual(["code", "correlation_id", "error"]);
    expect(corpo.code).toBe("consulta_falhou");
    expect(corpo.error).toBe("Falha ao executar a consulta.");
    expect(corpo.correlation_id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("preserva os cabeçalhos de CORS que a função passou", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = respostaDeErro({
      status: 403,
      codigo: "forbidden",
      mensagem: "Sem permissão.",
      headers: { "Access-Control-Allow-Origin": "https://exemplo.test" },
    });
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("https://exemplo.test");
  });

  it("repete a correlação no cabeçalho, para rastrear sem ler o corpo", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = respostaDeErro({ status: 400, codigo: "invalid_json", mensagem: "Body inválido." });
    const corpo = await res.json();
    expect(res.headers.get(CABECALHO_CORRELACAO)).toBe(corpo.correlation_id);
  });

  it("reaproveita a correlação já emitida pela função", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = respostaDeErro({
      status: 500,
      codigo: "internal_error",
      mensagem: "Erro interno.",
      correlacao: "11111111-2222-3333-4444-555555555555",
    });
    expect((await res.json()).correlation_id).toBe("11111111-2222-3333-4444-555555555555");
  });

  it("recusa status de sucesso — erro com 2xx é o defeito das etapas 191/192", () => {
    expect(() =>
      respostaDeErro({ status: 200, codigo: "x", mensagem: "y" }),
    ).toThrow(RangeError);
  });
});

describe("respostaDeErro — detalhe interno não vaza (etapa 180)", () => {
  it("manda o detalhe para o log e NÃO para o corpo", async () => {
    const espiao = vi.spyOn(console, "error").mockImplementation(() => {});
    const erroDoBanco = {
      code: "42P01",
      message: 'relation "public.lusha_contacts" does not exist',
      hint: "Perhaps you meant to reference the table...",
    };
    const res = respostaDeErro({
      status: 500,
      codigo: "consulta_falhou",
      mensagem: "Falha ao executar a consulta.",
      detalheInterno: erroDoBanco,
      escopo: "mcp-query",
    });
    const texto = await res.text();
    expect(texto).not.toContain("lusha_contacts");
    expect(texto).not.toContain("does not exist");
    expect(texto).not.toContain("42P01");
    expect(texto).not.toContain("Perhaps you meant");

    expect(espiao).toHaveBeenCalledTimes(1);
    const registrado = JSON.parse(espiao.mock.calls[0][0] as string);
    expect(registrado.scope).toBe("mcp-query");
    expect(registrado.code).toBe("consulta_falhou");
    expect(registrado.detail).toContain("lusha_contacts");
    expect(registrado.correlation_id).toBe(JSON.parse(texto).correlation_id);
  });

  it("não leva o host do fornecedor no corpo quando o detalhe é uma exceção", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = respostaDeErro({
      status: 504,
      codigo: "timeout",
      mensagem: "O serviço não respondeu dentro do prazo.",
      detalheInterno: new Error("tempo-limite de 15000ms excedido ao chamar api.lusha.com"),
    });
    expect(await res.text()).not.toContain("lusha.com");
  });
});

describe("auxiliares", () => {
  it("detalheParaLog resume Error, texto, objeto e vazio", () => {
    expect(detalheParaLog(new TypeError("quebrou"))).toBe("TypeError: quebrou");
    expect(detalheParaLog("texto")).toBe("texto");
    expect(detalheParaLog({ a: 1 })).toBe('{"a":1}');
    expect(detalheParaLog(undefined)).toBe("");
    expect(detalheParaLog(null)).toBe("");
  });

  it("detalheParaLog trunca em 500 caracteres — log é cobrado por volume", () => {
    expect(detalheParaLog("x".repeat(2000)).length).toBe(500);
  });

  it("detalheParaLog sobrevive a objeto circular", () => {
    const circular: Record<string, unknown> = {};
    circular.eu = circular;
    expect(() => detalheParaLog(circular)).not.toThrow();
  });

  it("registrarErroInterno omite detail quando não há detalhe", () => {
    const espiao = vi.spyOn(console, "error").mockImplementation(() => {});
    registrarErroInterno({ correlacao: "abc", codigo: "unauthorized" });
    const registrado = JSON.parse(espiao.mock.calls[0][0] as string);
    expect(registrado.detail).toBeUndefined();
    expect(registrado.scope).toBe("edge");
  });

  it("novaCorrelacao gera identificadores distintos", () => {
    expect(novaCorrelacao()).not.toBe(novaCorrelacao());
  });

  it("corpoDeErro monta o corpo sem Response", () => {
    expect(corpoDeErro("c", "m", "id")).toEqual({ error: "m", code: "c", correlation_id: "id" });
  });
});
