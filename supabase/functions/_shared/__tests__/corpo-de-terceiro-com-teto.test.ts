import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * GUARDA DO TETO DE LEITURA (A-029).
 *
 * Estas quatro edge functions baixam corpo de servidor que não é nosso: o site
 * do lead (detecção de tecnologia, descoberta de páginas) e o endpoint que o
 * cliente cadastrou (webhook, stream de auditoria). `await res.text()` ali lê
 * tudo antes de qualquer `slice` — um fluxo sem fim derruba a função por falta
 * de memória. Esta guarda falha se alguém voltar a ler sem teto.
 */
const EDGES = [
  "technographics-detect",
  "web-scrape-discover",
  "webhook-dispatcher",
  "audit-stream-runner",
];

const raiz = path.resolve(__dirname, "../../");

describe("corpo de terceiro é lido com teto (A-029)", () => {
  for (const edge of EDGES) {
    it(`${edge} lê o corpo com lerTextoComTeto`, () => {
      const codigo = fs.readFileSync(path.join(raiz, edge, "index.ts"), "utf8");
      expect(codigo).toContain("lerTextoComTeto(");
      expect(codigo).toContain("_shared/leitura-com-teto.ts");
    });

    it(`${edge} não lê corpo de resposta sem teto`, () => {
      const codigo = fs.readFileSync(path.join(raiz, edge, "index.ts"), "utf8");
      // `req.text()` (corpo da nossa própria requisição) continua permitido.
      const semTeto = codigo
        .split("\n")
        .map((linha, i) => ({ linha: linha.trim(), n: i + 1 }))
        .filter(
          ({ linha }) =>
            /\.text\(\)/.test(linha) &&
            !/\breq\.text\(\)|\brequest\.text\(\)/.test(linha) &&
            !linha.startsWith("//") &&
            !linha.startsWith("*"),
        );
      expect(semTeto).toEqual([]);
    });
  }
});
