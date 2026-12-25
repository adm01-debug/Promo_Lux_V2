import { describe, it, expect } from "vitest";
import { sanitizeCell } from "../csv";

describe("_shared/csv — E050 / A-089", () => {
  it("neutraliza célula que começa com =, +, @, tab ou CR", () => {
    expect(sanitizeCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(sanitizeCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(sanitizeCell("@import")).toBe("'@import");
    expect(sanitizeCell("\tx")).toBe("'\tx");
    expect(sanitizeCell("\rx")).toBe("'\rx");
  });

  it("mantém número negativo legítimo intacto", () => {
    expect(sanitizeCell("-5")).toBe("-5");
    expect(sanitizeCell(-12.34)).toBe("-12.34");
    expect(sanitizeCell("-0")).toBe("-0");
  });

  it("texto comum e vazio passam iguais", () => {
    expect(sanitizeCell("Acme Ltda")).toBe("Acme Ltda");
    expect(sanitizeCell(null)).toBe("");
    expect(sanitizeCell(undefined)).toBe("");
  });
});
