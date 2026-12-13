import { describe, expect, it } from "vitest";

import {
  custoPorAcerto,
  formatarUsd,
  rotuloDoProvider,
  taxaDeAcerto,
  totalEstimado,
} from "../api/enrichmentCost";

describe("enrichmentCost", () => {
  it("usa o nome comercial do provider e devolve o slug desconhecido", () => {
    expect(rotuloDoProvider("leadcontact")).toBe("LeadContact");
    expect(rotuloDoProvider("novo_provider")).toBe("novo_provider");
  });

  it("mostra 4 casas abaixo de um centavo para nao exibir custo zero", () => {
    expect(formatarUsd(0.0042)).toContain("0,0042");
    expect(formatarUsd(1.5)).toContain("1,50");
    expect(formatarUsd(0)).toContain("0,00");
  });

  it("substitui valor invalido por zero em vez de quebrar a tela", () => {
    expect(formatarUsd(Number.NaN)).toContain("0,00");
    expect(formatarUsd(Number.POSITIVE_INFINITY)).toContain("0,00");
  });

  it("calcula custo por acerto e devolve null quando nao houve acerto", () => {
    expect(custoPorAcerto({ cost_estimated: 0.5, hits: 2 })).toBeCloseTo(0.25);
    expect(custoPorAcerto({ cost_estimated: 0.5, hits: 0 })).toBeNull();
  });

  it("calcula a taxa de acerto em percentual inteiro", () => {
    expect(taxaDeAcerto({ hits: 1, runs: 3 })).toBe(33);
    expect(taxaDeAcerto({ hits: 2, runs: 2 })).toBe(100);
    expect(taxaDeAcerto({ hits: 0, runs: 0 })).toBe(0);
  });

  it("soma o custo estimado de todos os providers", () => {
    expect(totalEstimado([{ cost_estimated: 0.12 }, { cost_estimated: 0.08 }])).toBeCloseTo(0.2);
    expect(totalEstimado([])).toBe(0);
  });
});