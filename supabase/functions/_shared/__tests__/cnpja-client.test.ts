import { describe, expect, it, vi } from "vitest";
import {
  CnpjaClient,
  CnpjaError,
  limparCnpj,
} from "../cnpja-client.ts";

describe("limparCnpj", () => {
  it("remove pontuacao", () => {
    expect(limparCnpj("12.345.678/0001-90")).toBe("12345678000190");
  });

  it("aguenta entrada vazia", () => {
    expect(limparCnpj("")).toBe("");
  });
});

describe("CnpjaClient — montarUrl", () => {
  it("usa api.cnpja.com quando ha chave", () => {
    const c = new CnpjaClient({ apiKey: "chave" });
    expect(c.temChave).toBe(true);
    expect(c.montarUrl("12345678000190")).toBe(
      "https://api.cnpja.com/office/12345678000190",
    );
  });

  it("usa open.cnpja.com quando nao ha chave", () => {
    const c = new CnpjaClient({ apiKey: "" });
    expect(c.temChave).toBe(false);
    expect(c.montarUrl("12.345.678/0001-90")).toBe(
      "https://open.cnpja.com/office/12345678000190",
    );
  });

  it("quem chama pode forcar o modo aberto mesmo com chave", () => {
    const c = new CnpjaClient({ apiKey: "chave" });
    expect(c.montarUrl("12345678000190", false)).toBe(
      "https://open.cnpja.com/office/12345678000190",
    );
  });
});

describe("CnpjaClient — consultar", () => {
  it("manda Authorization so no modo com chave", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));

    await new CnpjaClient({ apiKey: "segredo", fetchImpl }).consultar("12345678000190");
    const comChave = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(comChave[0]).toBe("https://api.cnpja.com/office/12345678000190");
    expect((comChave[1].headers as Record<string, string>).Authorization).toBe("segredo");

    await new CnpjaClient({ apiKey: "", fetchImpl }).consultar("12345678000190");
    const aberta = fetchImpl.mock.calls[1] as unknown as [string, RequestInit];
    expect(aberta[0]).toBe("https://open.cnpja.com/office/12345678000190");
    expect((aberta[1].headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("devolve a resposta crua — 404 e 429 nao viram excecao", async () => {
    for (const status of [404, 429, 500]) {
      const c = new CnpjaClient({
        fetchImpl: vi.fn(async () => new Response("x", { status })),
      });
      const res = await c.consultar("12345678000190");
      expect(res.status).toBe(status);
    }
  });

  it("classifica falha de rede como CnpjaError retentavel", async () => {
    const c = new CnpjaClient({
      fetchImpl: vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    });
    await expect(c.consultar("12345678000190")).rejects.toMatchObject({
      name: "CnpjaError",
      errorClass: "network",
      retryable: true,
    });
  });

  it("classifica prazo estourado como timeout", async () => {
    const c = new CnpjaClient({
      timeoutMs: 5,
      fetchImpl: ((_url: string, init?: RequestInit) =>
        new Promise((_ok, falha) => {
          init?.signal?.addEventListener("abort", () => {
            const e = new Error("aborted");
            e.name = "AbortError";
            falha(e);
          });
        })) as unknown as typeof fetch,
    });

    const erro = await c.consultar("12345678000190").catch((e) => e);
    expect(erro).toBeInstanceOf(CnpjaError);
    expect(erro.errorClass).toBe("timeout");
  });

  it("devolve o erro de rede original em `cause`", async () => {
    const original = new TypeError("fetch failed");
    const c = new CnpjaClient({
      fetchImpl: vi.fn(async () => {
        throw original;
      }),
    });
    const erro = await c.consultar("12345678000190").catch((e) => e);
    expect(erro.cause).toBe(original);
  });
});