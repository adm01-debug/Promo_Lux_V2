import { describe, it, expect, vi } from "vitest";
import {
  budgetRefusalMessage,
  budgetRefusalStatus,
  checkOrgCreditBudget,
  parseOrgCreditBudgetDecision,
  type OrgCreditBudgetClient,
} from "../org-credit-budget.ts";

const LINHA_LIBERADA = {
  allowed: true,
  configured: true,
  monthly_credit_limit: 100,
  used_credits: 10,
  remaining_credits: 90,
  period_start: "2026-12-01T00:00:00Z",
};

function fakeClient(result: { data: unknown; error: { message?: string } | null }) {
  const rpc = vi.fn(async (_fn: string, _args: Record<string, unknown>) => result);
  return { client: { rpc } as unknown as OrgCreditBudgetClient, rpc };
}

describe("parseOrgCreditBudgetDecision", () => {
  it("lê a linha devolvida pela RPC (array de uma linha)", () => {
    const d = parseOrgCreditBudgetDecision([LINHA_LIBERADA]);
    expect(d).toMatchObject({
      allowed: true,
      configured: true,
      monthlyLimit: 100,
      usedCredits: 10,
      remainingCredits: 90,
      available: true,
    });
  });

  it("aceita o objeto solto", () => {
    expect(parseOrgCreditBudgetDecision(LINHA_LIBERADA).available).toBe(true);
  });

  it("recusa (fail-closed) quando a resposta não é uma decisão", () => {
    for (const entrada of [null, undefined, {}, [], [{}], "ok", 7, [{ allowed: "sim" }]]) {
      const d = parseOrgCreditBudgetDecision(entrada);
      expect(d.available).toBe(false);
      expect(d.allowed).toBe(false);
    }
  });

  it("preserva a recusa do banco quando o teto estourou", () => {
    const d = parseOrgCreditBudgetDecision([
      { ...LINHA_LIBERADA, allowed: false, used_credits: 100, remaining_credits: 0 },
    ]);
    expect(d.allowed).toBe(false);
    expect(d.available).toBe(true);
    expect(d.remainingCredits).toBe(0);
  });

  it("E110: organização sem teto é RECUSADA (configured=false fecha a porta)", () => {
    const d = parseOrgCreditBudgetDecision([
      { allowed: true, configured: false, monthly_credit_limit: null, used_credits: 42, remaining_credits: null },
    ]);
    expect(d).toMatchObject({ allowed: false, configured: false, available: true, monthlyLimit: null, usedCredits: 42 });
    expect(budgetRefusalStatus(d)).toBe(403);
    expect(budgetRefusalMessage(d)).toContain("Nenhum teto mensal");
  });
});

describe("checkOrgCreditBudget", () => {
  it("chama a RPC com provedor e unidades normalizadas", async () => {
    const { client, rpc } = fakeClient({ data: [LINHA_LIBERADA], error: null });
    const d = await checkOrgCreditBudget(client, { organizationId: "org-1", units: 0 });
    expect(d.allowed).toBe(true);
    expect(rpc).toHaveBeenCalledWith("check_org_credit_budget", {
      _org_id: "org-1",
      _provider: "lusha",
      _units: 1,
    });
  });

  it("recusa sem cliente service_role", async () => {
    const aviso = vi.fn();
    const d = await checkOrgCreditBudget(null, { organizationId: "org-1" }, aviso);
    expect(d.allowed).toBe(false);
    expect(aviso).toHaveBeenCalledWith("budget_check_no_client", expect.any(String));
  });

  it("recusa chamada paga sem organização", async () => {
    const { client, rpc } = fakeClient({ data: [LINHA_LIBERADA], error: null });
    const d = await checkOrgCreditBudget(client, { organizationId: "" });
    expect(d.allowed).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("recusa quando a RPC devolve erro", async () => {
    const aviso = vi.fn();
    const { client } = fakeClient({ data: null, error: { message: "permission denied" } });
    const d = await checkOrgCreditBudget(client, { organizationId: "org-1" }, aviso);
    expect(d).toMatchObject({ allowed: false, available: false });
    expect(aviso).toHaveBeenCalledWith("budget_check_failed", "permission denied");
  });

  it("recusa quando a RPC explode", async () => {
    const rpc = vi.fn(async () => {
      throw new Error("timeout");
    });
    const d = await checkOrgCreditBudget({ rpc } as unknown as OrgCreditBudgetClient, {
      organizationId: "org-1",
    });
    expect(d).toMatchObject({ allowed: false, available: false });
  });
});

describe("mensagem e código da recusa", () => {
  it("402 com texto de teto atingido quando a decisão veio do banco", () => {
    const d = parseOrgCreditBudgetDecision([
      { ...LINHA_LIBERADA, allowed: false, used_credits: 100, remaining_credits: 0 },
    ]);
    expect(budgetRefusalStatus(d)).toBe(402);
    expect(budgetRefusalMessage(d)).toContain("100 de 100");
  });

  it("503 com texto de verificação indisponível quando o portão não respondeu", () => {
    const d = parseOrgCreditBudgetDecision(null);
    expect(budgetRefusalStatus(d)).toBe(503);
    expect(budgetRefusalMessage(d)).toContain("recusada por segurança");
  });
});
