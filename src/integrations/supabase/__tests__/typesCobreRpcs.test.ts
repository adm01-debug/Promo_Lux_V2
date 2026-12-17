import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/**
 * GUARDA DO types.ts (A-035).
 *
 * `src/integrations/supabase/types.ts` é escrito à mão neste repo (o gerador do
 * Supabase CLI v10 reformata o arquivo inteiro e traz o schema `graphql_public`,
 * então não é usado em massa). Resultado medido em 2026-12-17: 14 funções
 * chamadas por `.rpc("...")` no código não tinham tipo nenhum, e uma coluna
 * obrigatória que faltava no arquivo escondeu o A-118 (criar meta de vendas
 * falhava com 23502 em produção porque `sales_goals.user_id` é NOT NULL).
 *
 * Esta guarda não compara com o banco (não há MCP de SQL para o projeto
 * oficial): compara o que o código chama com o que o arquivo declara. Função
 * nova chamada sem tipo = teste vermelho antes do merge.
 */

const raiz = path.resolve(__dirname, "../../../..");

function rpcsChamadosNoCodigo(): string[] {
  const saida = execFileSync(
    "grep",
    ["-rhoE", "\\.rpc\\(\\s*[\"'][a-z0-9_]+", "src", "supabase/functions"],
    { cwd: raiz, encoding: "utf8" },
  );
  const nomes = saida
    .split("\n")
    .filter(Boolean)
    .map((linha) => linha.replace(/.*["']/, ""));
  return [...new Set(nomes)].sort();
}

function funcoesTipadas(): string[] {
  const arquivo = fs.readFileSync(
    path.join(raiz, "src/integrations/supabase/types.ts"),
    "utf8",
  );
  const linhas = arquivo.split("\n");
  const inicio = linhas.indexOf("    Functions: {");
  const fim = linhas.findIndex((l, i) => i > inicio && l === "    Enums: {");
  const nomes: string[] = [];
  for (let i = inicio + 1; i < fim; i++) {
    const m = linhas[i].match(/^ {6}([a-z0-9_]+):/);
    if (m) nomes.push(m[1]);
  }
  return [...new Set(nomes)].sort();
}

describe("types.ts cobre o que o código chama", () => {
  it("toda função chamada por .rpc() tem tipo em types.ts", () => {
    const chamadas = rpcsChamadosNoCodigo();
    const tipadas = new Set(funcoesTipadas());
    const semTipo = chamadas.filter((nome) => !tipadas.has(nome));
    expect(semTipo).toEqual([]);
  });

  it("nenhuma função aparece duas vezes no bloco Functions", () => {
    const linhas = fs
      .readFileSync(path.join(raiz, "src/integrations/supabase/types.ts"), "utf8")
      .split("\n");
    const inicio = linhas.indexOf("    Functions: {");
    const fim = linhas.findIndex((l, i) => i > inicio && l === "    Enums: {");
    const nomes: string[] = [];
    for (let i = inicio + 1; i < fim; i++) {
      const m = linhas[i].match(/^ {6}([a-z0-9_]+):/);
      if (m) nomes.push(m[1]);
    }
    const repetidas = nomes.filter((n, i) => nomes.indexOf(n) !== i);
    expect(repetidas).toEqual([]);
  });

  it("o código chama pelo menos 150 funções do banco", () => {
    expect(rpcsChamadosNoCodigo().length).toBeGreaterThanOrEqual(150);
  });
});
