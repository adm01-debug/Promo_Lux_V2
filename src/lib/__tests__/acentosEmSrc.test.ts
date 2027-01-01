import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// A-109 / E047: acento perdido vira "?" no texto e o vendedor lê "neg?cio".
const QUEBRADOS =
  /\b(neg|dom|Confer|M|p|produ|Anima|se|organiza|est|n|j)\?{1,2}(cio|cios|nio|ncia|dia|gina|o|es|a)\b|\bj\? cadastrad/;

function arquivosDe(dir: string, saida: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) arquivosDe(caminho, saida);
    else if (/\.(ts|tsx)$/.test(nome) && !nome.includes("test"))
      saida.push(caminho);
  }
  return saida;
}

describe("acentos em src (E047)", () => {
  it("nenhuma tela tem palavra com acento perdido", () => {
    const culpados = arquivosDe("src").filter((f) =>
      QUEBRADOS.test(readFileSync(f, "utf-8")),
    );
    expect(culpados).toEqual([]);
  });

  it("a guarda reconhece os textos que chegaram à tela", () => {
    for (const ruim of [
      "funil de neg?cios",
      "o dom?nio do",
      "organiza??o",
      "ele n?o entra",
      "Empresa j? cadastrada",
    ]) {
      expect(QUEBRADOS.test(ruim)).toBe(true);
    }
  });
});
