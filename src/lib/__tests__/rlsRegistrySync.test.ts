import { describe, expect, it } from "vitest";
import { RLS_REGISTRY_TABLES, RLS_REGISTRY_EXEMPT } from "@/lib/rlsRegistry";
import { RLS_TABLES, RLS_TABLES_EXEMPT } from "../../../supabase/functions/_shared/rlsTableRegistry";

/**
 * Guarda de sincronia entre o espelho do frontend (`src/lib/rlsRegistry.ts`),
 * que alimenta o painel de cobertura, e o registry que o runner `rls-tests`
 * executa de fato (`supabase/functions/_shared/rlsTableRegistry.ts`).
 *
 * Sem este teste, uma tabela nova entrava em um dos dois arquivos e ficava
 * meses sem isolamento cross-org verificado — foi exatamente o que aconteceu
 * com 7 tabelas antes de serem realinhadas manualmente. Os desvios que existem
 * hoje são intencionais e ficam listados abaixo com o motivo.
 */

/** Tabelas cobertas pelo frontend que o runner não consegue exercitar. */
const SOMENTE_NO_FRONT: Record<string, string> = {
  // Exige `email_account_id` NOT NULL -> FK para `email_accounts`, que é isenta
  // (RLS por user_id) e não é criada pelo harness do `rls-tests`.
  email_sync_log:
    "depende de email_accounts, fora do harness do rls-tests; marcação informativa no painel",
};

/** Tabelas que só o runner conhece (não aparecem no painel do frontend). */
const SOMENTE_NA_EDGE: Record<string, string> = {
  email_sync_log: "mesma tabela acima, marcada como isenta na whitelist do runner",
};

function duplicadas(lista: string[]): string[] {
  const vistos = new Set<string>();
  const repetidas = new Set<string>();
  for (const item of lista) {
    if (vistos.has(item)) repetidas.add(item);
    vistos.add(item);
  }
  return [...repetidas].sort();
}

describe("registry RLS frontend x edge", () => {
  it("nenhuma lista tem tabela repetida", () => {
    expect(duplicadas(RLS_REGISTRY_TABLES)).toEqual([]);
    expect(duplicadas(RLS_REGISTRY_EXEMPT)).toEqual([]);
    expect(duplicadas(RLS_TABLES.map((t) => t.table))).toEqual([]);
    expect(duplicadas(RLS_TABLES_EXEMPT)).toEqual([]);
  });

  it("nenhuma tabela é testada e isenta ao mesmo tempo", () => {
    expect(RLS_REGISTRY_TABLES.filter((t) => RLS_REGISTRY_EXEMPT.includes(t))).toEqual([]);
    const edgeTabelas = RLS_TABLES.map((t) => t.table);
    expect(edgeTabelas.filter((t) => RLS_TABLES_EXEMPT.includes(t))).toEqual([]);
  });

  it("toda tabela do registry do frontend é conhecida pelo runner", () => {
    const edgeConhecidas = new Set([...RLS_TABLES.map((t) => t.table), ...RLS_TABLES_EXEMPT]);
    const orfas = RLS_REGISTRY_TABLES.filter(
      (t) => !edgeConhecidas.has(t) && !(t in SOMENTE_NO_FRONT),
    );
    expect(orfas).toEqual([]);
  });

  it("toda tabela exercitada pelo runner está no registry do frontend", () => {
    const frontConhecidas = new Set([...RLS_REGISTRY_TABLES, ...RLS_REGISTRY_EXEMPT]);
    const invisiveis = RLS_TABLES.map((t) => t.table).filter((t) => !frontConhecidas.has(t));
    expect(invisiveis).toEqual([]);
  });

  it("toda isenção do runner está no registry do frontend", () => {
    const frontConhecidas = new Set([...RLS_REGISTRY_TABLES, ...RLS_REGISTRY_EXEMPT]);
    const soNaEdge = RLS_TABLES_EXEMPT.filter(
      (t) => !frontConhecidas.has(t) && !(t in SOMENTE_NA_EDGE),
    );
    expect(soNaEdge).toEqual([]);
  });

  it("as isenções do frontend batem com as isenções do runner", () => {
    const soNoFront = RLS_REGISTRY_EXEMPT.filter((t) => !RLS_TABLES_EXEMPT.includes(t));
    expect(soNoFront).toEqual([]);
  });
});