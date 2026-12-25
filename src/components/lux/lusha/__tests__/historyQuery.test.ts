import { describe, expect, it, vi } from "vitest";
import { consultarHistoricoLusha } from "../historyQuery";

function tabelaFalsa(resultado: { data: unknown; error: unknown }) {
  const chamadas: Array<[string, unknown[]]> = [];
  const builder = {
    select: vi.fn((...a: unknown[]) => (chamadas.push(["select", a]), builder)),
    eq: vi.fn((...a: unknown[]) => (chamadas.push(["eq", a]), builder)),
    order: vi.fn((...a: unknown[]) => (chamadas.push(["order", a]), builder)),
    limit: vi.fn((...a: unknown[]) => (chamadas.push(["limit", a]), Promise.resolve(resultado))),
  };
  const from = vi.fn(() => builder);
  return { from, chamadas };
}

describe("consultarHistoricoLusha (A-183)", () => {
  it("filtra o hist?rico pela empresa ativa", async () => {
    const { from, chamadas } = tabelaFalsa({ data: [], error: null });

    await consultarHistoricoLusha(from as never, "org-1");

    expect(from).toHaveBeenCalledWith("lusha_dm_search_history");
    expect(chamadas).toContainEqual(["eq", ["organization_id", "org-1"]]);
  });

  it("mant?m a ordem mais recente primeiro e o teto de 200 linhas", async () => {
    const { from, chamadas } = tabelaFalsa({ data: [], error: null });

    await consultarHistoricoLusha(from as never, "org-1");

    expect(chamadas).toContainEqual(["order", ["created_at", { ascending: false }]]);
    expect(chamadas).toContainEqual(["limit", [200]]);
  });

  it("devolve o erro do banco para a tela poder mostrar a falha", async () => {
    const erro = { message: "sem permiss?o" };
    const { from } = tabelaFalsa({ data: null, error: erro });

    const r = await consultarHistoricoLusha(from as never, "org-1");

    expect(r.error).toBe(erro);
  });
});
