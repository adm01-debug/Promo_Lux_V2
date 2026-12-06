import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Item 17 do mapa: nenhuma edge function responde `Access-Control-Allow-Origin: *`.
 * O curinga faz qualquer site chamar a funcao com o token do proprio usuario.
 * Quem precisa de CORS usa `corsPara(req)` (ou a lista propria, como `health`).
 */
const DIR = join(process.cwd(), "supabase/functions");

/**
 * Excecoes justificadas: API servidor-a-servidor, autenticada por `x-api-key`,
 * sem cookie nem sessao de navegador — o curinga nao expoe credencial de usuario.
 */
const EXCECOES = new Set(["public-api"]);

function indexDeEdge(): string[] {
  return readdirSync(DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== "_shared")
    .map((e) => join(DIR, e.name, "index.ts"))
    .filter((p) => {
      try {
        readFileSync(p);
        return true;
      } catch {
        return false;
      }
    });
}

describe("CORS: origem restrita nas edge functions", () => {
  const arquivos = indexDeEdge();

  it("encontra as edge functions", () => {
    expect(arquivos.length).toBeGreaterThan(40);
  });

  it("nenhuma devolve Access-Control-Allow-Origin com curinga", () => {
    const cura = arquivos
      .filter((p) => !EXCECOES.has(p.split(/[\\/]/).at(-2) ?? ""))
      .filter((p) =>
        /["']Access-Control-Allow-Origin["']\s*:\s*["']\*["']/.test(
          readFileSync(p, "utf8"),
        ),
      );
    expect(cura).toEqual([]);
  });
});
