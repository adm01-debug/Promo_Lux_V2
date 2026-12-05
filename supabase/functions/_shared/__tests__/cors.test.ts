import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { corsPara, origemPermitida, corsHeaders } from "../cors.ts";

// `cors.ts` le Deno.env dentro das funcoes (lazy); o shim so precisa existir
// na hora da chamada, igual em cron-auth.test.ts.
const env: Record<string, string> = {};
Object.assign(globalThis, {
  Deno: {
    env: {
      get: (k: string) => env[k],
      set: (k: string, v: string) => {
        env[k] = v;
      },
      delete: (k: string) => {
        delete env[k];
      },
    },
  },
});

const original = env["CORS_EXTRA_ORIGINS"];

describe("corsPara: origem por requisicao", () => {
  beforeEach(() => {
    delete env["CORS_EXTRA_ORIGINS"];
  });
  afterEach(() => {
    if (original === undefined) delete env["CORS_EXTRA_ORIGINS"];
    else env["CORS_EXTRA_ORIGINS"] = original;
  });

  it("devolve a origem exata quando ela e legitima", async () => {
    const req = new Request("https://x/functions/v1/a", {
      headers: { Origin: "http://localhost:5173" },
    });
    expect(corsPara(req)["Access-Control-Allow-Origin"]).toBe(
      "http://localhost:5173",
    );
  });

  it("cai para a origem canonica quando a origem e estranha", async () => {
    const req = new Request("https://x/functions/v1/a", {
      headers: { Origin: "https://site-qualquer.example" },
    });
    expect(corsPara(req)["Access-Control-Allow-Origin"]).toBe(
      "https://promo-lux-v2.vercel.app",
    );
  });

  it("nunca devolve curinga", async () => {
    const semOrigem = new Request("https://x/functions/v1/a");
    expect(corsPara(semOrigem)["Access-Control-Allow-Origin"]).not.toBe("*");
  });

  it("sempre sinaliza Vary: Origin", async () => {
    const req = new Request("https://x/functions/v1/a", {
      headers: { Origin: "http://localhost:5173" },
    });
    expect(corsPara(req).Vary).toBe("Origin");
  });

  it("aceita origem extra vinda do ambiente", async () => {
    env["CORS_EXTRA_ORIGINS"] =
      "https://preview-abc.vercel.app, https://outro.example";
    const req = new Request("https://x/functions/v1/a", {
      headers: { Origin: "https://preview-abc.vercel.app" },
    });
    expect(corsPara(req)["Access-Control-Allow-Origin"]).toBe(
      "https://preview-abc.vercel.app",
    );
  });

  it("preserva os demais cabecalhos do SDK", async () => {
    const h = corsPara(new Request("https://x/functions/v1/a"));
    expect(h["Access-Control-Allow-Headers"]).toContain("traceparent");
    expect(h["Access-Control-Allow-Methods"]).toContain("OPTIONS");
  });
});

describe("origemPermitida", () => {
  it("trata Origin ausente sem quebrar", () => {
    delete env["CORS_EXTRA_ORIGINS"];
    expect(origemPermitida(null)).toBe("https://promo-lux-v2.vercel.app");
  });
});

describe("corsHeaders (compatibilidade)", () => {
  it("o objeto estatico continua existindo para as edges nao migradas", () => {
    expect(corsHeaders["Access-Control-Allow-Origin"]).toBe("*");
  });
});
