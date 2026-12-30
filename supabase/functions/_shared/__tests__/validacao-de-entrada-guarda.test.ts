import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * E151 — entrada de edge function passa pelo leitor unico.
 *
 * O plano prometia validacao com Zod em toda funcao (F01-F36/A-023). O criterio
 * real nao e "tem zod em algum lugar": e o corpo da requisicao sair de
 * `validarCorpo`/`validarValor` (ou `validarCorpoCompat`, quando o endpoint tem
 * dois contratos), para que erro de campo saia no formato unico de 422.
 *
 * A lista abaixo e o passivo conhecido: funcao que ainda le `req.json()` cru.
 * Ela SO PODE DIMINUIR — entrada nova aqui reprova o teste e obriga a migrar a
 * funcao em vez de repetir o padrao antigo.
 */
const DIR = join(process.cwd(), "supabase/functions");

/**
 * Funcoes que gastam credito, mandam e-mail/campanha ou sao contrato de
 * terceiro. Estas nao podem aparecer na lista de passivo de jeito nenhum.
 */
const CRITICAS = new Set([
  "lusha-decision-makers",
  "lusha-search",
  "lead-score-ai",
  "conversation-intel",
  "technographics-detect",
  "campaign-dispatch",
  "campaign-enqueue-recipients",
  "calendar-sync",
  "public-api",
  "scim",
  "extension-ingest",
  "bi-embed",
  "qa-ingest-run",
]);

function edges(): string[] {
  return readdirSync(DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== "_shared")
    .filter((e) => {
      try {
        readFileSync(join(DIR, e.name, "index.ts"));
        return true;
      } catch {
        return false;
      }
    })
    .map((e) => e.name);
}

/** Le `req.json()` cru e nao passa o valor por nenhum validador de contrato. */
function leCorpoCru(nome: string): boolean {
  const pasta = join(DIR, nome);
  let fonte: string;
  try {
    fonte = readFileSync(join(pasta, "index.ts"), "utf8");
  } catch {
    return false;
  }
  if (!fonte.includes("req.json")) return false;
  // Os validadores podem estar no index, no schema da funcao ou em _shared.
  const arquivos = readdirSync(pasta)
    .filter((f) => f.endsWith(".ts"))
    .map((f) => join(pasta, f));
  const shared = readdirSync(join(DIR, "_shared"))
    .filter((f) => f.endsWith(".ts") && !f.includes("__tests__"))
    .map((f) => join(DIR, "_shared", f));
  const todo = [...arquivos, ...shared].map((f) => readFileSync(f, "utf8")).join("\n");
  return !/validarCorpo|validarValor|validarCorpoCompat|safeParse/.test(todo);
}

describe("validacao de entrada das edge functions", () => {
  const nomes = edges();

  it("encontra as edge functions", () => {
    expect(nomes.length).toBeGreaterThan(40);
  });

  it("nenhuma funcao critica le o corpo sem validacao", () => {
    const criticasSemValidacao = nomes.filter((n) => CRITICAS.has(n) && leCorpoCru(n));
    expect(criticasSemValidacao).toEqual([]);
  });

  it("as funcoes criticas existem", () => {
    const ausentes = [...CRITICAS].filter((n) => !nomes.includes(n));
    expect(ausentes).toEqual([]);
  });

  it("a lista de passivo so pode diminuir", () => {
    const passivo = nomes.filter(leCorpoCru).sort();
    // Ao migrar uma funcao, apague-a daqui e mantenha o numero menor.
    expect(passivo).toEqual([]);
  });

  it("o leitor unico esta disponivel e reexportado", () => {
    const contrato = readFileSync(join(DIR, "_shared", "contrato.ts"), "utf8");
    expect(contrato).toContain("export async function validarCorpo<");
    expect(contrato).toContain("export function validarValor<");
    const compat = readFileSync(join(DIR, "_shared", "contrato-compat.ts"), "utf8");
    expect(compat).toContain("export async function validarCorpoCompat<");
  });
});
