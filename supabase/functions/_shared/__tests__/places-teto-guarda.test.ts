// E063 / O23-teto-places: guarda estrutural do teto unico da Places API.
//
// Todo caminho pago (contingencia de raspagem, releitura, fila e workflow)
// precisa passar por `fetchPlacesComTeto` (que confere o contador de 240/h por
// organizacao) e nenhum pode chamar `fetchPlacesResults` direto.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function fonte(rel: string): string {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

describe("E063 / O23-teto-places: teto unico da Places API", () => {
  const caminhos = [
    ["gmaps-proxy", "../../gmaps-proxy/index.ts"],
    ["scrape-queue-worker", "../../scrape-queue-worker/index.ts"],
    ["workflow-engine", "../../workflow-engine/execucao.ts"],
  ] as const;

  for (const [nome, rel] of caminhos) {
    it(`${nome}: nao chama fetchPlacesResults direto`, () => {
      const texto = fonte(rel);
      expect(texto).not.toMatch(/fetchPlacesResults\s*\(/);
      expect(texto).toContain("fetchPlacesComTeto(");
    });
  }

  it("gmaps-proxy: releitura e contingencia da criacao passam pelo teto", () => {
    const texto = fonte("../../gmaps-proxy/index.ts");
    const chamadas = texto.match(/fetchPlacesComTeto\(/g) ?? [];
    expect(chamadas.length).toBeGreaterThanOrEqual(2);
    expect(texto).toContain(
      '"Limite de consultas da Places API por hora atingido"',
    );
  });

  it("workflow-engine: os dois caminhos (busca e enrich) passam pelo teto", () => {
    const texto = fonte("../../workflow-engine/execucao.ts");
    const chamadas = texto.match(/fetchPlacesComTeto\(/g) ?? [];
    expect(chamadas.length).toBeGreaterThanOrEqual(2);
  });

  it("scrape-queue-worker: recusa devolve false para nova tentativa", () => {
    const texto = fonte("../../scrape-queue-worker/index.ts");
    expect(texto).toContain("consulta.recusado");
    expect(texto).toContain("places_fallback_teto_atingido");
  });
});
