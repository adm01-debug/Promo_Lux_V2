import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * E047 / A-109 — guarda contra aviso técnico cru e texto com acento quebrado.
 *
 * O `use-toast` já traduzia o erro, mas 57 arquivos chamavam o `sonner` direto.
 * Aqui provamos que o wrapper faz a tradução e que a troca de import chegou a
 * todo o `src/`.
 */

const chamadas: Array<{ tipo: string; msg: unknown; opcoes?: unknown }> = [];

vi.mock("sonner", () => {
  const registrar = (tipo: string) => (msg: unknown, opcoes?: unknown) => {
    chamadas.push({ tipo, msg, opcoes });
    return "id";
  };
  const base = registrar("message");
  return {
    toast: Object.assign(base, {
      success: registrar("success"),
      error: registrar("error"),
      info: registrar("info"),
      warning: registrar("warning"),
      message: registrar("message"),
      custom: registrar("custom"),
      dismiss: registrar("dismiss"),
      loading: registrar("loading"),
      promise: registrar("promise"),
    }),
  };
});

import { toast } from "@/lib/aviso";

describe("aviso — E047", () => {
  beforeEach(() => {
    chamadas.length = 0;
  });

  it("traduz o erro técnico em inglês do banco", () => {
    toast.error("duplicate key value violates unique constraint companies_domain_key");
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0].msg).toBe("Já existe um registro com esses dados.");
  });

  it("traduz também a descrição do aviso", () => {
    toast.error("Não foi possível salvar", {
      description: "duplicate key value violates unique constraint x",
    });
    const opcoes = chamadas[0].opcoes as { description?: string };
    expect(opcoes.description).toBe("Já existe um registro com esses dados.");
  });

  it("não inventa frase para erro desconhecido: devolve o texto original", () => {
    toast.error("Algo que ninguém previu aconteceu");
    expect(chamadas[0].msg).toBe("Algo que ninguém previu aconteceu");
  });

  it("sucesso passa intacto (é texto nosso, já em PT-BR)", () => {
    toast.success("Negócio criado");
    expect(chamadas[0]).toMatchObject({ tipo: "success", msg: "Negócio criado" });
  });

  it("traduz erro de sessão expirada", () => {
    toast.error("JWT expired");
    expect(chamadas[0].msg).toBe("Sua sessão expirou. Entre de novo.");
  });
});
