import { describe, it, expect } from "vitest";
import { resumirMotivo } from "@/hooks/useWebhooks";

describe("resumirMotivo", () => {
  it("mantem motivo curto intacto", () => {
    expect(resumirMotivo("HTTP 404")).toBe("HTTP 404");
  });

  it("corta motivo longo e sinaliza com reticencias", () => {
    const longo = "x".repeat(300);
    const saida = resumirMotivo(longo, 120);
    expect(saida.length).toBe(120);
    expect(saida.endsWith("\u2026")).toBe(true);
  });

  it("nao vaza quebras de linha nem espacos repetidos", () => {
    expect(resumirMotivo("HTTP 500\n\n  falhou   aqui")).toBe(
      "HTTP 500 falhou aqui",
    );
  });

  it("preserva o codigo do erro definitivo no resumo", () => {
    const motivo =
      "HTTP 404: o endereco do webhook recusou a entrega (erro definitivo, sem nova tentativa)";
    expect(resumirMotivo(motivo)).toContain("HTTP 404");
  });
});
