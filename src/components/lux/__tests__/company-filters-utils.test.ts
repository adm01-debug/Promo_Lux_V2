import { describe, it, expect } from "vitest";
import {
  getScoreRange,
  getScoreTier,
  SCORE_TIER_LABEL,
  getScoreTextClass,
  getScoreBgClass,
  getScoreGlowClass,
} from "../company-filters-utils";

describe("classificacao de empresa por nota", () => {
  const NOTAS = [0, 59, 60, 74, 75, 89, 90, 100];

  it("cada nota cai numa unica faixa", () => {
    expect(NOTAS.map(getScoreRange)).toEqual([
      "<60",
      "<60",
      "60-74",
      "60-74",
      "75-89",
      "75-89",
      "90+",
      "90+",
    ]);
  });

  it("o nivel e derivado da faixa, nunca da tela", () => {
    expect(NOTAS.map(getScoreTier)).toEqual([
      "baixo",
      "baixo",
      "regular",
      "regular",
      "bom",
      "bom",
      "excelente",
      "excelente",
    ]);
  });

  it("o rotulo acompanha o nivel", () => {
    expect(SCORE_TIER_LABEL[getScoreTier(95)]).toBe("Excelente");
    expect(SCORE_TIER_LABEL[getScoreTier(80)]).toBe("Bom");
    expect(SCORE_TIER_LABEL[getScoreTier(65)]).toBe("Regular");
    expect(SCORE_TIER_LABEL[getScoreTier(10)]).toBe("Baixo");
  });

  it("as variantes de fundo diferem so no contorno, nao no nivel", () => {
    const fam: Record<string, string> = {
      "bg-success": "excelente",
      "bg-primary": "bom",
      "bg-warning": "regular",
      "bg-muted": "baixo",
      "bg-destructive": "baixo",
    };
    for (const nota of NOTAS) {
      const esperado = getScoreTier(nota);
      for (const v of ["padrao", "anel", "simples"] as const) {
        const classe = getScoreBgClass(nota, v);
        const familia = Object.keys(fam).find((k) => classe.startsWith(k));
        expect(familia, "classe " + classe + " da variante " + v).toBeDefined();
        expect(fam[familia as string], "nota " + nota + " variante " + v).toBe(
          esperado,
        );
      }
    }
  });

  it("o brilho so existe nos dois niveis de topo", () => {
    expect(getScoreGlowClass(95)).toContain("success");
    expect(getScoreGlowClass(80)).toContain("primary");
    expect(getScoreGlowClass(65)).toBe("");
    expect(getScoreGlowClass(10)).toBe("");
  });

  it("a cor do texto distingue os quatro niveis", () => {
    const classes = NOTAS.map((n) => getScoreTextClass(n));
    expect(new Set([classes[0], classes[2], classes[4], classes[6]]).size).toBe(
      4,
    );
  });
});
