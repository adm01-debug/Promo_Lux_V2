/**
 * A-007 — a entrega de webhook nao pode seguir redirecionamento as cegas.
 * Teste estatico do arquivo da edge: garante que o envio passa pelo envelope
 * que revalida cada salto e que ninguem volte ao `fetch` cru (o padrao do
 * fetch e seguir redirecionamento, o que reabre a porta da rede interna).
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const edge = readFileSync(join(__dirname, "..", "..", "webhook-dispatcher", "index.ts"), "utf8");

describe("A-007: webhook nao sai para a rede interna nem depois de redirecionar", () => {
  it("usa o envelope que revalida cada salto", () => {
    expect(edge).toContain("fetchSemSairParaRedeInterna");
    expect(edge).toContain('from "../_shared/ssrf-guard.ts"');
  });

  it("nao chama fetch cru para a URL do webhook", () => {
    expect(edge).not.toMatch(/await fetch\(wh\.url/);
  });

  it("continua checando a URL cadastrada antes de gastar tentativa", () => {
    expect(edge).toContain("assertSafeOutboundUrl(wh.url)");
  });

  it("registra a entrega como bloqueada, sem guardar o corpo da resposta", () => {
    expect(edge).toMatch(/if \(!saida\.ok\)[\s\S]{0,600}?Redirecionamento bloqueado/);
    expect(edge).toMatch(/Redirecionamento bloqueado[\s\S]{0,200}?response_body: null/);
  });

  it("nao retenta destino bloqueado", () => {
    expect(edge).toMatch(/Redirecionamento bloqueado[\s\S]{0,200}?next_retry_at: null/);
  });
});
