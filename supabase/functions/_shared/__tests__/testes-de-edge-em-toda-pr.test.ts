import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * GUARDA DO "TODA PR RODA OS TESTES DAS EDGES" (A-133).
 *
 * 11 arquivos de teste escritos para `deno test` ficavam na lista de exclusão
 * do projeto `edge`: não rodavam no `npm run test` nem na CI de PR, só na
 * rotina diária — que vinha sendo cancelada. Regressão em upsert de empresas,
 * normalização do Instagram, SCIM, preferência de notificação e seleção de
 * órfãos do bucket só apareceria no dia seguinte, ou nunca.
 *
 * Agora eles rodam pela ponte em `__tests__/_shims/`. Esta guarda falha se
 * alguém voltar a excluí-los.
 */
const raiz = path.resolve(__dirname, "../../../..");
const config = fs.readFileSync(path.join(raiz, "vitest.config.ts"), "utf8");

const ANTES_EXCLUIDOS = [
  "gmaps-mapper.test.ts",
  "places-fallback.test.ts",
  "places-usage.test.ts",
  "companies-upsert.test.ts",
  "hiker-normalize.test.ts",
  "hiker-normalize-extra.test.ts",
  "instagram-config-hash.test.ts",
  "scim-core.test.ts",
  "scrape-results-save.test.ts",
  "selecao-de-orfaos.test.ts",
  "notification-preferences.test.ts",
];

describe("testes das edge functions rodam em toda PR (A-133)", () => {
  it("nenhum deles está na lista de exclusão do vitest", () => {
    const naLista = ANTES_EXCLUIDOS.filter((nome) => config.includes(nome));
    expect(naLista).toEqual([]);
  });

  it("os 11 arquivos continuam existindo e são de verdade", () => {
    const sumidos: string[] = [];
    for (const nome of ANTES_EXCLUIDOS) {
      const achados = [
        `supabase/functions/_shared/__tests__/${nome}`,
        `supabase/functions/prune-job-exports/__tests__/${nome}`,
      ].filter((p) => fs.existsSync(path.join(raiz, p)));
      if (achados.length === 0) sumidos.push(nome);
      else {
        const texto = fs.readFileSync(path.join(raiz, achados[0]), "utf8");
        expect(texto, `${nome} ficou sem teste nenhum`).toContain("Deno.test(");
      }
    }
    expect(sumidos).toEqual([]);
  });

  it("a ponte do Deno está no lugar", () => {
    expect(config).toContain("_shims/deno-asserts.ts");
    expect(config).toContain("_shims/deno-global.ts");
    for (const shim of ["deno-asserts.ts", "deno-global.ts"]) {
      expect(fs.existsSync(path.join(__dirname, "_shims", shim))).toBe(true);
    }
  });
});
