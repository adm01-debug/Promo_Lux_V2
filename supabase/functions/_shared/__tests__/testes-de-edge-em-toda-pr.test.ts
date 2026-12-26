import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * GUARDA DO "TODA PR RODA OS TESTES DAS EDGES" (A-133).
 *
 * Teste escrito para `deno test` que fica fora do `include` do projeto `edge`
 * não roda no `npm run test` nem na CI de PR, só na rotina diária — que vinha
 * sendo cancelada. Eles rodam pela ponte em `__tests__/_shims/`.
 *
 * Esta guarda varre `supabase/` e falha se algum arquivo com `Deno.test`
 * ficar fora do `include` (ou cair no `exclude`). Só `rls-tests` fica de fora:
 * depende de function publicada.
 */
const raiz = path.resolve(__dirname, "../../../..");
const config = fs.readFileSync(path.join(raiz, "vitest.config.ts"), "utf8");

const usaDenoTest = /Deno\.test(\.(only|ignore))?\s*\(/;

function arquivosComDenoTest(pasta: string): string[] {
  return fs
    .readdirSync(path.join(raiz, pasta), { withFileTypes: true })
    .flatMap((item) => {
      const caminho = `${pasta}/${item.name}`;
      if (item.isDirectory()) {
        return ["node_modules", "rls-tests"].includes(item.name)
          ? []
          : arquivosComDenoTest(caminho);
      }
      if (!/\.[cm]?[jt]sx?$/.test(item.name)) return [];
      return usaDenoTest.test(fs.readFileSync(path.join(raiz, caminho), "utf8"))
        ? [caminho]
        : [];
    });
}

describe("testes das edge functions rodam em toda PR (A-133)", () => {
  it("o include e o exclude do projeto edge são os que a varredura espelha", () => {
    expect(config).toContain(
      'include: ["supabase/functions/**/__tests__/**/*.test.ts"]',
    );
    expect(config).toContain('exclude: ["**/_shims/**"]');
  });

  it.each(["Deno.test(", "Deno.test.only(", "Deno.test.ignore("])(
    "a varredura enxerga %s",
    (forma) => {
      expect(usaDenoTest.test(forma)).toBe(true);
    },
  );

  it("todo arquivo com Deno.test casa com o include do vitest", () => {
    const achados = arquivosComDenoTest("supabase");
    expect(achados.length).toBeGreaterThan(0);
    const foraDoVitest = achados.filter(
      (p) =>
        !/^supabase\/functions\/(.+\/)?__tests__\/.+\.test\.ts$/.test(p) ||
        p.includes("/_shims/"),
    );
    expect(
      foraDoVitest,
      "mova para uma pasta __tests__/ com nome *.test.ts",
    ).toEqual([]);
  });

  it("a ponte do Deno está no lugar", () => {
    expect(config).toContain("_shims/deno-asserts.ts");
    expect(config).toContain("_shims/deno-global.ts");
    for (const shim of ["deno-asserts.ts", "deno-global.ts"]) {
      expect(fs.existsSync(path.join(__dirname, "_shims", shim))).toBe(true);
    }
  });
});
