import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { corsPara } from "../../_shared/cors.ts";

const fonte = readFileSync("supabase/functions/auth-rate-limit/index.ts", "utf-8");

/** Cabeçalhos que o navegador anunciou em produção (2026-12-23) ao tentar logar. */
const ENVIADOS_PELA_TELA = ["x-client-info", "traceparent", "content-type", "apikey", "authorization"];

describe("auth-rate-limit: a tela alcança a trava", () => {
  it("usa a lista única de cabeçalhos, sem cópia própria", () => {
    expect(fonte).toContain("corsPara(req)");
    expect(fonte).not.toContain("Access-Control-Allow-Headers");
  });

  it("o pré-voo libera tudo o que a tela envia", () => {
    const req = new Request("https://x/functions/v1/auth-rate-limit", {
      headers: { Origin: "https://promo-lux-v2.vercel.app" },
    });
    const h = corsPara(req);
    const liberados = h["Access-Control-Allow-Headers"].split(",").map((c) => c.trim());
    expect(liberados).toEqual(expect.arrayContaining(ENVIADOS_PELA_TELA));
    expect(h["Access-Control-Allow-Origin"]).toBe("https://promo-lux-v2.vercel.app");
  });
});
