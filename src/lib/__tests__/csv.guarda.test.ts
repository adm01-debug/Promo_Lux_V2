import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

/**
 * E050 / A-089: guarda contra regressao da injeção de fórmula.
 *
 * Todo arquivo que produz `text/csv` tem de passar as células por
 * `sanitizeCell` (ou pelo helper que já o usa: `buildCsv`, `csv.ts`,
 * `jobReportCsv.ts`, `sourceQualityReport.ts`). Arquivo novo que crie CSV
 * "na mão" reprova aqui antes de chegar na mão de alguém.
 *
 * Exceções declaradas: quem só *recebe* upload ou só declara o MIME para
 * download binário nunca formata célula.
 */

const RAIZ = join(__dirname, "..", "..", "..");

const IGNORAR = new Set([
  "node_modules",
  "dist",
  "coverage",
  ".git",
  "__tests__",
  "test",
]);

/** Arquivos que só recebem upload / copiam bytes — não montam célula. */
const SO_RECEBE_UPLOAD = new Set([
  "src/components/lux/companies/ImportCompaniesDialog.tsx",
  // E090: copia bytes de um objeto ja pronto (bucket ativo -> bucket frio),
  // nao monta celula nem gera CSV.
  "supabase/functions/prune-job-exports/arquivamento.ts",
]);

/** Helpers que já neutralizam fórmula internamente. */
const AJUDANTES = [
  "sanitizeCell",
  "buildCsv",
  "downloadCsv",
  "downloadCSV",
  "buildReportCsv",
  "@/lib/csv",
  "./csv",
  "_shared/csv.ts",
];

function arquivos(dir: string, achados: string[] = []): string[] {
  for (const entrada of readdirSync(dir)) {
    if (IGNORAR.has(entrada)) continue;
    const caminho = join(dir, entrada);
    if (statSync(caminho).isDirectory()) arquivos(caminho, achados);
    else if (/\.(ts|tsx|mts)$/.test(entrada) && !/\.test\./.test(entrada))
      achados.push(caminho);
  }
  return achados;
}

describe("guardas de CSV — E050", () => {
  it("todo arquivo que produz text/csv passa pelo helper de sanitizeCell", () => {
    const suspeitos: string[] = [];
    for (const base of ["src", join("supabase", "functions")]) {
      for (const caminho of arquivos(join(RAIZ, base))) {
        const fonte = readFileSync(caminho, "utf8");
        if (!fonte.includes("text/csv")) continue;
        const rel = relative(RAIZ, caminho).split(sep).join("/");
        if (SO_RECEBE_UPLOAD.has(rel)) continue;
        if (AJUDANTES.some((h) => fonte.includes(h))) continue;
        suspeitos.push(rel);
      }
    }
    expect(suspeitos).toEqual([]);
  });
});
