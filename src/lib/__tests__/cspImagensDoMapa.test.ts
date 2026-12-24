import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Guarda do CSP de producao (vercel.json).
//
// Causa raiz deste teste: `img-src` listava apenas tiles do OpenStreetMap,
// unpkg e googleusercontent, mas `MapMarkerIcons.tsx` carrega os marcadores do
// Leaflet de `cdnjs.cloudflare.com` e os icones coloridos (verde = qualificado,
// vermelho = descartado) de `raw.githubusercontent.com`. O navegador bloqueava
// os dois e o mapa aparecia sem marcador nenhum, sem erro visivel na tela.
//
// O teste le os dominios diretamente do codigo do mapa: se alguem trocar a
// origem de um icone sem atualizar o CSP, ele falha aqui em vez de falhar em
// producao.

const RAIZ = resolve(__dirname, "../../..");

function lerCsp(): Record<string, string> {
  const cfg = JSON.parse(readFileSync(resolve(RAIZ, "vercel.json"), "utf8")) as {
    headers?: { source: string; headers: { key: string; value: string }[] }[];
  };
  const bloco = cfg.headers?.find((h) => h.source === "/(.*)");
  const csp = bloco?.headers.find((h) => h.key === "Content-Security-Policy");
  if (!csp) throw new Error("vercel.json sem Content-Security-Policy em /(.*)");

  const diretivas: Record<string, string> = {};
  for (const parte of csp.value.split(";")) {
    const [nome, ...fontes] = parte.trim().split(/\s+/);
    if (nome) diretivas[nome] = fontes.join(" ");
  }
  return diretivas;
}

function origensDeImagemDoMapa(): string[] {
  const src = readFileSync(
    resolve(RAIZ, "src/components/lux/map/MapMarkerIcons.tsx"),
    "utf8",
  );
  const urls = src.match(/https:\/\/[a-zA-Z0-9.-]+\/[^"'\s]*/g) ?? [];
  return [...new Set(urls.map((u) => new URL(u).origin))];
}

describe("CSP de producao cobre as imagens do mapa", () => {
  it("todo dominio de icone do Leaflet esta liberado em img-src", () => {
    const imgSrc = lerCsp()["img-src"] ?? "";
    const origens = origensDeImagemDoMapa();

    expect(origens.length).toBeGreaterThan(0);
    for (const origem of origens) {
      expect(
        imgSrc,
        `img-src nao libera ${origem}; o marcador do mapa sera bloqueado em producao`,
      ).toContain(origem);
    }
  });

  it("mantem as protecoes que nao podem cair", () => {
    const d = lerCsp();
    expect(d["object-src"]).toBe("'none'");
    expect(d["frame-ancestors"]).toBe("'none'");
    expect(d["base-uri"]).toBe("'self'");
    expect(d["script-src"]).not.toContain("'unsafe-eval'");
  });
});