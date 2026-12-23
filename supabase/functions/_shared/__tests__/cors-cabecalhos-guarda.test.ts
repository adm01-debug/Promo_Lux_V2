import { readdirSync, readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CABECALHOS_SDK } from "../cors.ts";

/**
 * A tela carimba `traceparent` em toda chamada de function
 * (`src/lib/tracingBrowser.ts`). Function com lista propria sem ele e barrada
 * pelo navegador, sem log no servidor: foi assim com 15 delas, de 06 a 23/12/2026.
 */
const RAIZ = "supabase/functions";
/** Nao sao chamadas pela tela: API de clientes e gateway de automacao. */
const FORA_DA_TELA = new Set(["public-api", "mcp-query"]);

describe("toda function aceita os cabecalhos que a tela envia", () => {
  it("a lista unica inclui traceparent", () => {
    expect(CABECALHOS_SDK.split(", ")).toContain("traceparent");
  });

  it("nenhuma function escreve a lista a mao", () => {
    const comListaPropria = readdirSync(RAIZ, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith("_") && !FORA_DA_TELA.has(d.name))
      .filter((d) => {
        const arquivo = `${RAIZ}/${d.name}/index.ts`;
        if (!existsSync(arquivo)) return false;
        const listas = readFileSync(arquivo, "utf-8").match(/Access-Control-Allow-Headers["']?\s*:\s*[^\n]*\n?[^\n]*/g) ?? [];
        return listas.some((l) => !l.includes("CABECALHOS_SDK"));
      })
      .map((d) => d.name);
    expect(comListaPropria).toEqual([]);
  });
});
