// Regra 17 do plano de QA: `manager` no enum sem lugar no comparador derruba o
// motor de workflow (403 em toda acao), por isso a hierarquia tem teste proprio.
import { describe, it, expect } from "vitest";
import { hasMinRole } from "../role-rank.ts";

describe("role-rank", () => {
  it("gerente atende sdr e manager, mas nao admin", () => {
    expect(hasMinRole("manager", "sdr")).toBe(true);
    expect(hasMinRole("manager", "manager")).toBe(true);
    expect(hasMinRole("manager", "admin")).toBe(false);
  });

  it("hierarquia antiga segue igual", () => {
    expect(hasMinRole("admin", "admin")).toBe(true);
    expect(hasMinRole("sdr", "sdr")).toBe(true);
    expect(hasMinRole("sdr", "manager")).toBe(false);
    expect(hasMinRole("viewer", "sdr")).toBe(false);
    expect(hasMinRole("viewer", "viewer")).toBe(true);
  });

  it("papel desconhecido ou vazio nunca atende", () => {
    expect(hasMinRole(null, "viewer")).toBe(false);
    expect(hasMinRole("", "viewer")).toBe(false);
    expect(hasMinRole("dono", "viewer")).toBe(false);
  });
});