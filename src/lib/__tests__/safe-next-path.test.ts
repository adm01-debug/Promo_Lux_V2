import { describe, it, expect } from "vitest";
import { safeNextPath } from "@/lib/safe-next-path";

describe("safeNextPath", () => {
  it("aceita caminho relativo same-origin", () => {
    expect(safeNextPath("?next=/painel/leads")).toBe("/painel/leads");
  });

  it("recusa destino absoluto com //, evitando open redirect", () => {
    expect(safeNextPath("?next=//evil.example")).toBeNull();
  });

  it("recusa URL absoluta (http) e javascript:", () => {
    expect(safeNextPath("?next=https://evil.example")).toBeNull();
    expect(safeNextPath("?next=javascript:alert(1)")).toBeNull();
  });

  it("devolve null quando o parametro nao existe ou vem vazio", () => {
    expect(safeNextPath("")).toBeNull();
    expect(safeNextPath("?next=")).toBeNull();
  });
});
