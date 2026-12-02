// Teste do auxiliar de tempo-limite (etapas 181–190 de docs/qa/04-PLANO.md).
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fetchComPrazo,
  rotuloDoDestino,
  TempoLimiteExcedidoError,
  PRAZOS_MS,
  PRAZO_PADRAO_MS,
} from "../fetch-timeout.ts";

const fetchOriginal = globalThis.fetch;

/** fetch que só resolve quando o sinal abortar — simula fornecedor travado. */
function fetchQueNuncaResponde(): typeof globalThis.fetch {
  return vi.fn((_input: unknown, init?: RequestInit) => {
    return new Promise<Response>((_resolve, reject) => {
      const signal = init?.signal;
      if (!signal) return; // sem sinal, pendura para sempre (o bug que o auxiliar corrige)
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
  }) as unknown as typeof globalThis.fetch;
}

afterEach(() => {
  globalThis.fetch = fetchOriginal;
  vi.restoreAllMocks();
});

describe("fetchComPrazo", () => {
  it("desiste no prazo com erro nomeado em vez de esperar para sempre", async () => {
    globalThis.fetch = fetchQueNuncaResponde();

    const erro = await fetchComPrazo("https://fornecedor.example/envio", { method: "POST" }, { prazoMs: 20 })
      .then(() => null)
      .catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(TempoLimiteExcedidoError);
    expect((erro as TempoLimiteExcedidoError).prazoMs).toBe(20);
    expect((erro as TempoLimiteExcedidoError).rotulo).toBe("fornecedor.example");
    expect((erro as Error).message).toContain("tempo-limite de 20ms");
  });

  it("devolve a resposta e repassa método, cabeçalhos e corpo quando o destino responde", async () => {
    const espiao = vi.fn(async () => new Response(JSON.stringify({ id: "m1" }), { status: 200 }));
    globalThis.fetch = espiao as unknown as typeof globalThis.fetch;

    const res = await fetchComPrazo(
      "https://gmail.googleapis.com/x",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" },
      { prazoMs: PRAZOS_MS.envioEmail },
    );

    expect(res.ok).toBe(true);
    await expect(res.json()).resolves.toEqual({ id: "m1" });
    const init = espiao.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(init.body).toBe("{}");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("não engole erro de rede como tempo-limite", async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError("rede indisponível");
    }) as unknown as typeof globalThis.fetch;

    await expect(fetchComPrazo("https://fornecedor.example", {}, { prazoMs: 5_000 })).rejects.toThrow(
      "rede indisponível",
    );
  });

  it("encaminha o cancelamento do chamador sem rotular como tempo-limite", async () => {
    globalThis.fetch = fetchQueNuncaResponde();
    const ctrl = new AbortController();
    const chamada = fetchComPrazo("https://fornecedor.example", { signal: ctrl.signal }, { prazoMs: 5_000 });
    ctrl.abort(new Error("cancelado pelo chamador"));

    const erro = await chamada.then(() => null).catch((e: unknown) => e);
    expect(erro).not.toBeInstanceOf(TempoLimiteExcedidoError);
    expect((erro as Error).message).toBe("cancelado pelo chamador");
  });

  it("usa o rótulo informado em vez do host, e recusa prazo inválido", async () => {
    globalThis.fetch = fetchQueNuncaResponde();

    const erro = await fetchComPrazo("https://fornecedor.example/x?token=abc", {}, { prazoMs: 10, rotulo: "envio Gmail" })
      .then(() => null)
      .catch((e: unknown) => e);
    expect((erro as TempoLimiteExcedidoError).rotulo).toBe("envio Gmail");

    await expect(fetchComPrazo("https://fornecedor.example", {}, { prazoMs: 0 })).rejects.toThrow(TypeError);
  });

  it("rotuloDoDestino expõe só o host, nunca a query string", () => {
    expect(rotuloDoDestino("https://api.lusha.com/v2/person?token=segredo")).toBe("api.lusha.com");
    expect(rotuloDoDestino(new URL("https://graph.microsoft.com/v1.0/me"))).toBe("graph.microsoft.com");
    expect(rotuloDoDestino("nao-e-url")).toBe("destino desconhecido");
  });

  it("todos os prazos nomeados são positivos e o padrão existe", () => {
    expect(PRAZO_PADRAO_MS).toBeGreaterThan(0);
    for (const [nome, ms] of Object.entries(PRAZOS_MS)) {
      expect(ms, nome).toBeGreaterThan(0);
    }
  });
});
