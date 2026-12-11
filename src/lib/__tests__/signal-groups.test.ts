import { describe, expect, it } from "vitest";
import { agruparPorEmpresa } from "@/lib/signal-groups";

const sinal = (id: string, company_name: string, strength: string, created_at: string, type = "website_visit") => ({
  id,
  company_name,
  strength,
  created_at,
  type,
});

describe("agruparPorEmpresa", () => {
  it("reune a mesma empresa e conta por forca", () => {
    const g = agruparPorEmpresa([
      sinal("1", "Acme", "high", "2026-01-01T00:00:00Z"),
      sinal("2", "Acme", "low", "2026-01-03T00:00:00Z"),
      sinal("3", "Acme", "medium", "2026-01-02T00:00:00Z"),
    ]);
    expect(g).toHaveLength(1);
    expect(g[0].total).toBe(3);
    expect(g[0].fortes).toBe(1);
    expect(g[0].medias).toBe(1);
    expect(g[0].fracos).toBe(1);
    expect(g[0].forca).toBe("high");
    expect(g[0].ultimoEm).toBe("2026-01-03T00:00:00Z");
  });

  it("junta nomes iguais com caixa e espacos diferentes", () => {
    const g = agruparPorEmpresa([
      sinal("1", "Acme  Ltda", "low", "2026-01-01T00:00:00Z"),
      sinal("2", "acme ltda", "low", "2026-01-02T00:00:00Z"),
    ]);
    expect(g).toHaveLength(1);
    expect(g[0].total).toBe(2);
    expect(g[0].empresa).toBe("Acme Ltda");
  });

  it("ordena por sinais fortes e depois por volume", () => {
    const g = agruparPorEmpresa([
      sinal("1", "Beta", "low", "2026-01-01T00:00:00Z"),
      sinal("2", "Beta", "low", "2026-01-01T00:00:00Z"),
      sinal("3", "Beta", "low", "2026-01-01T00:00:00Z"),
      sinal("4", "Alfa", "high", "2026-01-01T00:00:00Z"),
    ]);
    expect(g.map((x) => x.empresa)).toEqual(["Alfa", "Beta"]);
  });

  it("ordena os sinais do grupo do mais recente para o mais antigo", () => {
    const g = agruparPorEmpresa([
      sinal("1", "Acme", "low", "2026-01-01T00:00:00Z"),
      sinal("2", "Acme", "low", "2026-01-05T00:00:00Z"),
    ]);
    expect(g[0].sinais.map((s) => s.id)).toEqual(["2", "1"]);
  });

  it("nao descarta empresa sem nome nem sinal sem tipo", () => {
    const g = agruparPorEmpresa([sinal("1", "  ", "medium", "2026-01-01T00:00:00Z", "")]);
    expect(g[0].empresa).toBe("Empresa sem nome");
    expect(g[0].tipos).toEqual([]);
  });

  it("lista os tipos distintos sem repetir", () => {
    const g = agruparPorEmpresa([
      sinal("1", "Acme", "low", "2026-01-01T00:00:00Z", "hiring"),
      sinal("2", "Acme", "low", "2026-01-02T00:00:00Z", "hiring"),
      sinal("3", "Acme", "low", "2026-01-03T00:00:00Z", "funding"),
    ]);
    expect(g[0].tipos).toEqual(["hiring", "funding"]);
  });
});
