import { describe, it, expect } from "vitest";
import { toast } from "@/lib/aviso";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

/**
 * E047 / A-109 — a traducao que o wrapper aplica em todo aviso de erro.
 *
 * O `use-toast` ja traduzia, mas 57 arquivos chamavam o `sonner` direto e
 * repassavam a mensagem crua do banco. O wrapper `@/lib/aviso` fecha isso; aqui
 * guardamos o comportamento que ele garante.
 */
describe("aviso — E047", () => {
  it("traduz o erro tecnico em ingles do banco", () => {
    expect(
      traduzirErroTecnico(
        "duplicate key value violates unique constraint companies_domain_key",
      ),
    ).toBe("Já existe um registro com esses dados.");
  });

  it("traduz erro de sessao expirada", () => {
    expect(traduzirErroTecnico("JWT expired")).toBe(
      "Sua sessão expirou. Entre de novo.",
    );
  });

  it("nao inventa frase para erro desconhecido: devolve o texto original", () => {
    expect(traduzirErroTecnico("Algo que ninguem previu")).toBe(
      "Algo que ninguem previu",
    );
  });

  it("o wrapper expoe a mesma API do sonner", () => {
    for (const metedo of [
      "success",
      "error",
      "info",
      "warning",
      "message",
      "custom",
      "dismiss",
      "promise",
    ]) {
      expect(typeof (toast as unknown as Record<string, unknown>)[metedo]).toBe(
        "function",
      );
    }
  });

  it("toast.error existe e aceita texto com descricao", () => {
    expect(() =>
      toast.error("falhou", { description: "Failed to fetch" }),
    ).not.toThrow();
  });
});
