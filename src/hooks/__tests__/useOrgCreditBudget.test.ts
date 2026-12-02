import { describe, it, expect } from "vitest";
import {
  ORG_CREDIT_BUDGET_UNSET,
  budgetUsagePercent,
  parseOrgCreditBudget,
} from "../useOrgCreditBudget";

const LINHA = {
  configured: true,
  monthly_credit_limit: 200,
  used_credits: 50,
  remaining_credits: 150,
  exceeded: false,
  period_start: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-02T08:00:00Z",
};

describe("parseOrgCreditBudget", () => {
  it("lê a linha da RPC (array de uma linha)", () => {
    expect(parseOrgCreditBudget([LINHA])).toEqual({
      configured: true,
      monthlyLimit: 200,
      usedCredits: 50,
      remainingCredits: 150,
      exceeded: false,
      periodStart: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-02T08:00:00Z",
    });
  });

  it("organização sem teto: consumo continua visível, teto não", () => {
    const b = parseOrgCreditBudget([
      {
        configured: false,
        monthly_credit_limit: null,
        used_credits: 42,
        remaining_credits: null,
        exceeded: false,
        period_start: "2026-12-01T00:00:00Z",
        updated_at: null,
      },
    ]);
    expect(b.configured).toBe(false);
    expect(b.monthlyLimit).toBeNull();
    expect(b.usedCredits).toBe(42);
  });

  it("resposta vazia ou inválida vira 'sem teto'", () => {
    for (const entrada of [null, undefined, [], {}, "ok"]) {
      expect(parseOrgCreditBudget(entrada)).toEqual(ORG_CREDIT_BUDGET_UNSET);
    }
  });

  it("não marca estouro quando não há teto definido", () => {
    const b = parseOrgCreditBudget([{ ...LINHA, configured: false, exceeded: true }]);
    expect(b.exceeded).toBe(false);
  });

  it("marca estouro quando o banco diz que estourou", () => {
    const b = parseOrgCreditBudget([
      { ...LINHA, used_credits: 200, remaining_credits: 0, exceeded: true },
    ]);
    expect(b.exceeded).toBe(true);
    expect(b.remainingCredits).toBe(0);
  });

  it("teto zero é teto: bloqueia tudo e não é tratado como ausência", () => {
    const b = parseOrgCreditBudget([
      { ...LINHA, monthly_credit_limit: 0, used_credits: 0, remaining_credits: 0, exceeded: true },
    ]);
    expect(b.configured).toBe(true);
    expect(b.monthlyLimit).toBe(0);
    expect(b.exceeded).toBe(true);
  });
});

describe("budgetUsagePercent", () => {
  it("calcula o percentual consumido", () => {
    expect(budgetUsagePercent(parseOrgCreditBudget([LINHA]))).toBe(25);
  });

  it("limita a 100 quando o consumo passou do teto", () => {
    const b = parseOrgCreditBudget([{ ...LINHA, used_credits: 500, exceeded: true }]);
    expect(budgetUsagePercent(b)).toBe(100);
  });

  it("devolve null sem teto ou com teto zero (evita divisão por zero)", () => {
    expect(budgetUsagePercent(ORG_CREDIT_BUDGET_UNSET)).toBeNull();
    expect(
      budgetUsagePercent(parseOrgCreditBudget([{ ...LINHA, monthly_credit_limit: 0 }])),
    ).toBeNull();
  });
});
