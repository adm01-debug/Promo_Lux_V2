import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * E034 — todo tipo de notificação que o código grava precisa passar na regra do
 * banco (`notifications_type_check`) e ter rótulo no sino. Sem a primeira o
 * insert é recusado e o aviso some; sem a segunda o sino mostra o código cru.
 */

function arquivos(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : arquivos(p);
    return /\.tsx?$/.test(e.name) && !e.name.includes(".test.") ? [p] : [];
  });
}

/** Valores da definição mais recente da regra nas migrations. */
function tiposAceitos(): string[] {
  const dir = "supabase/migrations";
  const definicoes = readdirSync(dir)
    .sort()
    .flatMap((f) => [
      ...readFileSync(join(dir, f), "utf8").matchAll(
        /notifications_type_check\s+CHECK\s*\(([^;]*?)\)\s*(?:NOT VALID\s*)?[;,]/gi,
      ),
    ]);
  const ultima = definicoes.at(-1)?.[1] ?? "";
  return [...ultima.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
}

/**
 * Literais de `type:` nos arquivos que inserem em `notifications`. Só conta o
 * objeto que também tem `title` por perto: é o formato da linha do sino.
 */
function tiposGravados(): Map<string, string> {
  const gravados = new Map<string, string>();
  for (const arquivo of [
    ...arquivos("src"),
    ...arquivos("supabase/functions"),
  ]) {
    const src = readFileSync(arquivo, "utf8");
    if (
      !/from\(\s*["']notifications["']\s*\)\s*\.\s*(insert|upsert)\(/.test(src)
    )
      continue;
    const linhas = src.split("\n");
    linhas.forEach((linha, i) => {
      const expr = /^\s*type:\s*(.+?),?\s*$/.exec(linha)?.[1];
      if (!expr) return;
      const vizinhas = linhas.slice(Math.max(0, i - 2), i + 3).join("\n");
      if (!/\btitle\b/.test(vizinhas)) return;
      // Em `cond === "x" ? "a" : "b"` só os ramos são gravados.
      const ramos = expr.includes("?") ? expr.slice(expr.indexOf("?")) : expr;
      for (const m of ramos.matchAll(/["']([a-z_]+)["']/g))
        gravados.set(m[1], arquivo);
    });
  }
  return gravados;
}

describe("tipos de notificação (E034)", () => {
  const gravados = tiposGravados();

  it("a varredura encontra os gravadores conhecidos", () => {
    expect([...gravados.keys()]).toEqual(
      expect.arrayContaining([
        "automation",
        "system",
        "signal",
        "scrape",
        "enrichment",
      ]),
    );
  });

  it("todo tipo gravado passa na regra do banco", () => {
    const aceitos = tiposAceitos();
    expect([...gravados].filter(([tipo]) => !aceitos.includes(tipo))).toEqual(
      [],
    );
  });

  it("todo tipo gravado tem rótulo no sino", () => {
    const painel = readFileSync(
      "src/components/lux/NotificationsPanel.tsx",
      "utf8",
    );
    const bloco = /const typeLabels[^{]*\{([^}]*)\}/.exec(painel)?.[1] ?? "";
    const rotulados = [...bloco.matchAll(/^\s*([a-z_]+):/gm)].map((m) => m[1]);
    expect([...gravados].filter(([tipo]) => !rotulados.includes(tipo))).toEqual(
      [],
    );
  });
});
