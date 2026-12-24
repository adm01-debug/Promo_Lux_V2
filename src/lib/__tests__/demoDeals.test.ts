import { describe, expect, it } from "vitest";
import { DEMO_DEALS, DEMO_DEAL_STAGES } from "@/lib/demoDeals";
import { shouldShowDemoNotice } from "@/lib/demoViews";

describe("funil do modo demonstracao", () => {
  it("a tela de negocios mostra o funil em vez do aviso de demo", () => {
    expect(shouldShowDemoNotice("deals", true)).toBe(false);
  });

  it("todo negocio aponta para uma etapa existente", () => {
    const ids = new Set(DEMO_DEAL_STAGES.map((s) => s.id));
    expect(DEMO_DEALS.every((d) => ids.has(d.stage_id))).toBe(true);
  });

  it("tem pelo menos um negocio aberto, um ganho e um perdido", () => {
    const tipo = new Map(DEMO_DEAL_STAGES.map((s) => [s.id, s.type]));
    const porTipo = (t: string) => DEMO_DEALS.filter((d) => tipo.get(d.stage_id) === t);
    expect(porTipo("open").length).toBeGreaterThan(0);
    expect(porTipo("won").length).toBeGreaterThan(0);
    expect(porTipo("lost").length).toBeGreaterThan(0);
  });

  it("negocio fechado tem data de fechamento e negocio aberto nao tem", () => {
    const tipo = new Map(DEMO_DEAL_STAGES.map((s) => [s.id, s.type]));
    for (const d of DEMO_DEALS) {
      const t = tipo.get(d.stage_id);
      expect(!!d.closed_at).toBe(t !== "open");
    }
  });
});
