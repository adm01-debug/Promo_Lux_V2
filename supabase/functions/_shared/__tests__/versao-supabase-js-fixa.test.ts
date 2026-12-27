import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * E129 / E130: guarda contra regressao da versao flutuante.
 *
 * `@supabase/supabase-js@2` busca a ultima da serie 2 no momento da
 * publicacao da funcao. Um alvo novo pode quebrar as 80 edges de uma vez, em
 * producao, sem ninguem ter mexido nelas. Toda edge tem de fixar a versao.
 */
const RAIZ = join(__dirname, "..", "..");
const ACEITA = /@supabase\/supabase-js@\d+\.\d+\.\d+/g;
const FLUTUANTE = /@supabase\/supabase-js@\d+(?=\"|'|`|\/|\s|$)/;

function arquivos(dir: string): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(dir)) {
    if (nome === "node_modules") continue;
    const caminho = join(dir, nome);
    if (caminho.endsWith("versao-supabase-js-fixa.test.ts")) continue;
    // mcp/index.ts e GERADO pelo build a partir de src/lib/mcp/; quem o protege
    // e o guard `scripts/ci/check-mcp-bundle.mjs` (etapa 279), nao este.
    if (caminho.endsWith("functions/mcp/index.ts")) continue;
    if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho));
    else if (nome.endsWith(".ts")) saida.push(caminho);
  }
  return saida;
}

describe("versao do supabase-js nas funcoes do servidor", () => {
  const todos = arquivos(RAIZ);

  it("nenhum arquivo usa serie flutuante (E129/E130)", () => {
    const ruins = todos
      .filter((f) => FLUTUANTE.test(readFileSync(f, "utf-8")))
      .map((f) => f.replace(RAIZ, ""));
    expect(ruins).toEqual([]);
  });

  it("quem importa usa a mesma versao fixa", () => {
    const versoes = new Set<string>();
    for (const f of todos) {
      for (const m of readFileSync(f, "utf-8").matchAll(ACEITA)) versoes.add(m[0]);
    }
    expect([...versoes]).toEqual(["@supabase/supabase-js@2.49.4"]);
  });
});
