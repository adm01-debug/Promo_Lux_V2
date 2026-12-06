import { describe, it, expect } from "vitest";
import { normalizeStrength, strengthLabel, strengthColors } from "./strength";

// N15: estes helpers sairam do CompanyDetailModal sem mudar de regra. O teste
// e o que prova que a forca do sinal do banco (pt-BR ou en-US) cai sempre na
// mesma faixa — antes so a tela mostrava, sem nada travando a decisao.
describe("normalizeStrength", () => {
  it.each(["high", "HIGH", "alta", "ALTA", "forte", "hot"])(
    "trata %s como alta",
    (v) => {
      expect(normalizeStrength(v)).toBe("high");
    },
  );

  it.each(["low", "baixa", "FRACA", "cold"])("trata %s como baixa", (v) => {
    expect(normalizeStrength(v)).toBe("low");
  });

  it("texto desconhecido, vazio e nulo caem no meio", () => {
    expect(normalizeStrength("média")).toBe("medium");
    expect(normalizeStrength("")).toBe("medium");
    expect(normalizeStrength(null)).toBe("medium");
    expect(normalizeStrength(undefined)).toBe("medium");
  });
});

describe("strengthLabel", () => {
  it("rotula as tres faixas em pt-BR", () => {
    expect(strengthLabel("high")).toBe("🔥 Alta");
    expect(strengthLabel("medium")).toBe("Média");
    expect(strengthLabel("low")).toBe("Baixa");
  });
});

describe("strengthColors", () => {
  it("tem cor para cada faixa que normalizeStrength devolve", () => {
    for (const f of ["high", "medium", "low"] as const) {
      expect(strengthColors[normalizeStrength(f)]).toBeTruthy();
    }
  });
});
