import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * E035 (A-034): tabela assinada em `postgres_changes` e fora da publicacao
 * `supabase_realtime` nao gera erro, a tela so deixa de se atualizar.
 *
 * PUBLICADAS e a lista unica: o codigo do front tem de assinar exatamente ela, e o
 * guard de banco (secao 35 de check-auth-gates.sql) exige o mesmo no replay.
 * Tabela nova ao vivo = migration + esta lista + a do guard.
 */
const PUBLICADAS = [
  "automation_execution_logs",
  "automation_steps",
  "companies",
  "deals",
  "lusha_dm_search_history",
  "notifications",
  "scrape_dead_letter",
  "scrape_jobs",
  "scrape_queue",
  "scrape_results",
  "workflows",
];

function listarFonte(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : listarFonte(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

describe("E035: publicacao do Realtime", () => {
  const fontes = listarFonte(join(process.cwd(), "src")).map((f) =>
    readFileSync(f, "utf8"),
  );
  // Cada assinatura e `"postgres_changes", { ...table: "x"... }`.
  const assinaturas = fontes.flatMap((s) => [
    ...s.matchAll(
      /["']postgres_changes["']\s*,\s*\{([^}]*(?:\$\{[^}]*\}[^}]*)*)\}/g,
    ),
  ]);
  const tabelas = assinaturas.map(
    (m) => m[1].match(/table:\s*["'](\w+)["']/)?.[1],
  );

  it("le a tabela de todas as assinaturas", () => {
    const usos = fontes.join("\n").match(/["']postgres_changes["']/g) ?? [];
    expect(assinaturas.length).toBe(usos.length);
    expect(tabelas).not.toContain(undefined);
  });

  it("o front assina exatamente as tabelas publicadas", () => {
    expect([...new Set(tabelas)].sort()).toEqual(PUBLICADAS);
  });

  it("o guard de banco confere a mesma lista", () => {
    const guard = readFileSync(
      join(process.cwd(), "scripts/sql/check-auth-gates.sql"),
      "utf8",
    );
    const lista =
      guard.match(/_esperadas text\[\] := ARRAY\[([^\]]+)\]/)?.[1] ?? "";
    expect([...lista.matchAll(/'(\w+)'/g)].map((m) => m[1])).toEqual(
      PUBLICADAS,
    );
  });
});
