import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * ADR-004: toda tabela adicionada a publicacao supabase_realtime precisa de RLS ativa e
 * de ao menos uma policy. Sem isso o Realtime entrega a linha para qualquer autenticado.
 */
const DIR = join(process.cwd(), "supabase/migrations");

const sql = readdirSync(DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(DIR, f), "utf8"))
  .join("\n");

const publicadas = [...sql.matchAll(/ADD TABLE public\.(\w+)/gi)].map((m) =>
  m[1].toLowerCase(),
);

describe("ADR-004: tabelas publicadas no Realtime", () => {
  it("encontra as tabelas publicadas", () => {
    expect(publicadas.length).toBeGreaterThan(5);
  });

  it("todas tem RLS habilitada em alguma migration", () => {
    const desprotegidas = [...new Set(publicadas)].filter((t) => {
      const liga = new RegExp(
        `ALTER TABLE (?:public\\.)?${t} ENABLE ROW LEVEL SECURITY`,
        "i",
      );
      const desliga = new RegExp(
        `ALTER TABLE (?:public\\.)?${t} DISABLE ROW LEVEL SECURITY`,
        "i",
      );
      const ultimoLiga = sql.search(liga);
      const ultimoDesliga = sql.search(desliga);
      return ultimoLiga === -1 || ultimoDesliga > ultimoLiga;
    });
    expect(desprotegidas).toEqual([]);
  });

  it("todas tem ao menos uma policy", () => {
    const semPolicy = [...new Set(publicadas)].filter(
      (t) =>
        !new RegExp(
          `CREATE POLICY[^;\\n]*\\n?[^;]*ON public\\.${t}\\b`,
          "i",
        ).test(sql),
    );
    expect(semPolicy).toEqual([]);
  });
});
