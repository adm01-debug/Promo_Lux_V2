import { describe, expect, it } from "vitest";
import { checkStageTransition, isClosedStageType } from "@/lib/deal-stages";

const stages = [
  { id: "s-lead", name: "Lead", type: "open" },
  { id: "s-prop", name: "Proposta", type: "open" },
  { id: "s-won", name: "Ganho", type: "won" },
  { id: "s-lost", name: "Perdido", type: "lost" },
];

describe("checkStageTransition", () => {
  it("permite andar entre etapas abertas, inclusive voltando", () => {
    expect(checkStageTransition(stages, "s-prop", "s-lead").allowed).toBe(true);
    expect(checkStageTransition(stages, "s-lead", "s-prop").allowed).toBe(true);
  });

  it("permite fechar a partir de etapa aberta", () => {
    expect(checkStageTransition(stages, "s-prop", "s-won").allowed).toBe(true);
    expect(checkStageTransition(stages, "s-prop", "s-lost").allowed).toBe(true);
  });

  it("recusa reabrir negocio ganho e explica o motivo", () => {
    const r = checkStageTransition(stages, "s-won", "s-lead");
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain("ganho");
  });

  it("recusa reabrir negocio perdido", () => {
    const r = checkStageTransition(stages, "s-lost", "s-prop");
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain("perdido");
  });

  it("recusa troca direta entre ganho e perdido", () => {
    expect(checkStageTransition(stages, "s-won", "s-lost").allowed).toBe(false);
    expect(checkStageTransition(stages, "s-lost", "s-won").allowed).toBe(false);
  });

  it("nao bloqueia reordenacao nem destino desconhecido", () => {
    expect(checkStageTransition(stages, "s-won", "s-won").allowed).toBe(true);
    expect(checkStageTransition(stages, null, "s-won").allowed).toBe(true);
    expect(
      checkStageTransition(stages, "s-won", "etapa-removida").allowed,
    ).toBe(true);
  });
});

describe("isClosedStageType", () => {
  it("reconhece apenas ganho e perdido", () => {
    expect(isClosedStageType("won")).toBe(true);
    expect(isClosedStageType("lost")).toBe(true);
    expect(isClosedStageType("open")).toBe(false);
    expect(isClosedStageType(null)).toBe(false);
    expect(isClosedStageType(undefined)).toBe(false);
  });
});
