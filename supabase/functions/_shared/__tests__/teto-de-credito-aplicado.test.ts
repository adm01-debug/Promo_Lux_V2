import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A-063 — teto de crédito por organização.
 *
 * O teto (`public.check_org_credit_budget`, lido por
 * `_shared/org-credit-budget.ts`) era conferido só em `lusha-reveal` e
 * `lusha-decision-makers`. O Oráculo (`oracle-search-decisors`) falava com a
 * mesma conta paga da Lusha sem perguntar nada: o teto que travava a revelação
 * era furado pela busca de decisores.
 *
 * Este teste não roda a função (elas são `serve()` de Deno) — ele garante que
 * o portão continua escrito em cada uma delas. É guarda de regressão: tirar a
 * checagem volta a permitir gasto sem teto.
 */

const FUNCTIONS = join(__dirname, "..", "..");

function fonte(nome: string): string {
  return readFileSync(join(FUNCTIONS, nome, "index.ts"), "utf8");
}

/** Edges que gastam crédito pago da Lusha e por isso precisam do teto. */
const COM_TETO = ["lusha-reveal", "lusha-decision-makers", "oracle-search-decisors", "lusha-search"];

describe("teto de crédito aplicado nas edges pagas (A-063)", () => {
  it.each(COM_TETO)("%s consulta o teto antes da chamada paga", (nome) => {
    const src = fonte(nome);
    expect(src).toMatch(/checkOrgCreditBudget\(/);
    expect(src).toMatch(/provider:\s*"lusha"/);
  });

  it.each(COM_TETO)("%s recusa quando o teto não libera", (nome) => {
    const src = fonte(nome);
    // Fail-closed: a decisão `allowed` já vem false quando a RPC não respondeu,
    // então basta que a recusa exista. Sem ela, a checagem seria enfeite.
    expect(src).toMatch(/if\s*\(!\s*\w+\.allowed\)/);
    expect(src).toMatch(/credit_budget_exceeded/);
  });

  it("a busca do Oráculo registra o volume no mesmo ledger que o teto lê", () => {
    const src = fonte("oracle-search-decisors");
    expect(src).toMatch(/logLushaCreditUsage\(/);
    expect(src).toMatch(/operation:\s*"decision_makers"/);
  });

  it("E110: lusha-search passa pela trava e registra o consumo no mesmo ledger", () => {
    const src = fonte("lusha-search");
    expect(src).toMatch(/checkOrgCreditBudget\(/);
    expect(src).toMatch(/provider:\s*"lusha"/);
    expect(src).toMatch(/operation:\s*"search_contacts"/);
  });

  it("E110: a trava de orçamento recusa organização sem teto (fail-closed)", () => {
    const src = readFileSync(join(FUNCTIONS, "..", "functions", "_shared", "org-credit-budget.ts"), "utf8");
    expect(src).toMatch(/configured !== true/);
  });

  it("o endpoint MCP não faz chamada paga — por isso não tem teto", () => {
    // A auditoria listou `mcp` como "sem teto". Medido em 2026-12-17: a função
    // só lê o próprio banco (zero `fetch(`), então não há gasto a limitar. Se
    // alguém acrescentar uma chamada externa, este teste cai e obriga a decidir
    // sobre o teto junto.
    const src = fonte("mcp");
    expect(src).not.toMatch(/fetch\(/);
  });
});
