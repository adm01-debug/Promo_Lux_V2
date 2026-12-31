// Teste estrutural do interruptor "Places API (New)" no create do proxy (P-04).
//
// O interruptor (src/components/lux/PlacesApiNewToggle.tsx) grava a flag
// use_places_api_new, mas nenhum caminho de raspagem a lia: ligar ou desligar
// não mudava nada. O create passa a ler a flag antes do scraper externo e, com
// ela ligada, vai direto à Places API pelo mesmo gravador da contingência, com
// teto por hora. Desligada, o caminho continua o de antes.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

function trechoDoCreate(): string {
  const inicio = fonte.indexOf('"is_places_api_new_enabled"');
  const fim = fonte.indexOf("idempotency_keys", inicio);
  expect(inicio, "o create não lê a flag do interruptor").toBeGreaterThan(0);
  expect(fim).toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

describe("gmaps-proxy: interruptor Places API (New)", () => {
  it("lê a flag antes de chamar o scraper externo", () => {
    const trecho = trechoDoCreate();
    expect(trecho.indexOf("placesDireto")).toBeGreaterThan(0);
    expect(trecho.indexOf("if (!placesDireto) {")).toBeLessThan(
      trecho.indexOf("${GMAPS_API_BASE}/jobs"),
    );
  });

  it("com a flag ligada, cobra o teto por hora antes da consulta paga", () => {
    const trecho = trechoDoCreate();
    const teto = trecho.indexOf("limitPerHour: LIMITE_PLACES_DIRETO_POR_HORA");
    expect(teto).toBeGreaterThan(0);
    // E063: a consulta paga passa pelo wrapper do teto único.
    expect(teto).toBeLessThan(trecho.indexOf("fetchPlacesComTeto("));
    expect(fonte).toContain("const LIMITE_PLACES_DIRETO_POR_HORA = 240;");
  });

  it("a consulta direta reaproveita o gravador da contingência", () => {
    const trecho = trechoDoCreate();
    const consulta = trecho.indexOf("fetchPlacesComTeto(");
    expect(trecho.indexOf("saveScrapeResults(", consulta)).toBeGreaterThan(
      consulta,
    );
  });
});
