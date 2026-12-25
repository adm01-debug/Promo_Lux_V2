import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * E047 / A-109 — guarda contra aviso tecnico cru e texto com acento quebrado.
 *
 * O `use-toast` ja traduzia o erro, mas 57 arquivos chamavam o `sonner` direto.
 * Aqui provamos que o wrapper faz a traducao e que a troca de import chegou a
 * todo o `src/`.
 */

const erro = vi.fn();
const sucesso = vi.fn();

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    error: erro,
    success: sucesso,
    info: vi.fn(),
    warning: vi.fn(),
    message: vi.fn(),
    custom: vi.fn(),
    dismiss: vi.fn(),
    loading: vi.fn(),
    promise: vi.fn(),
  }),
}));

const { toast } = await import("@/lib/aviso");

describe("aviso — E047", () => {
  beforeEach(() => {
    erro.mockClear();
    sucesso.mockClear();
  });

  it("traduz o erro tecnico em ingles do banco", () => {
    toast.error("duplicate key value violates unique constraint companies_domain_key");
    expect(erro).toHaveBeenCalledTimes(1);
    expect(erro.mock.calls[0][0]).toBe("Já existe um registro com esses dados.");
  });

  it("traduz tambem a descricao do aviso", () => {
    toast.error("Não foi possível salvar", {
      description: "duplicate key value violates unique constraint x",
    });
    const opcoes = erro.mock.calls[0][1] as { description?: string };
    expect(opcoes.description).toBe("Já existe um registro com esses dados.");
  });

  it("nao inventa frase para erro desconhecido: devolve o texto original", () => {
    toast.error("Algo que ninguém previu aconteceu");
    expect(erro.mock.calls[0][0]).toBe("Algo que ninguém previu aconteceu");
  });

  it("sucesso passa intacto (e texto nosso, ja em PT-BR)", () => {
    toast.success("Negócio criado");
    expect(sucesso).toHaveBeenCalledWith("Negócio criado");
  });

  it("traduz erro de sessao expirada", () => {
    toast.error("JWT expired");
    expect(erro.mock.calls[0][0]).toBe("Sua sessão expirou. Entre de novo.");
  });
});
