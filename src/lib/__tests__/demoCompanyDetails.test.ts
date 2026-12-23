import { describe, expect, it } from "vitest";
import { detalhesDeExemplo } from "@/lib/demoCompanyDetails";
import { DEMO_COMPANIES_FULL } from "@/lib/demoData";

describe("detalhesDeExemplo", () => {
  it("preenche as quatro abas do modal, sem depender do banco", () => {
    const d = detalhesDeExemplo(0);
    expect(d.contacts.length).toBeGreaterThan(0);
    expect(d.signals.length).toBeGreaterThan(0);
    expect(d.timeline.length).toBeGreaterThan(0);
    expect(d.technologies.length).toBeGreaterThan(0);
  });

  it("todo contato tem nome e papel, e todo sinal tem texto legivel", () => {
    for (let i = 0; i < DEMO_COMPANIES_FULL.length; i++) {
      const d = detalhesDeExemplo(i);
      expect(d.contacts.every((c) => !!c.full_name && !!c.role)).toBe(true);
      expect(d.signals.every((s) => !!s.signal && !s.signal.includes("?"))).toBe(true);
      expect(d.timeline.every((t) => !!t.action && !!t.date)).toBe(true);
    }
  });

  it("e deterministico: a mesma empresa mostra sempre o mesmo conteudo", () => {
    expect(detalhesDeExemplo(2)).toEqual(detalhesDeExemplo(2));
  });
});
