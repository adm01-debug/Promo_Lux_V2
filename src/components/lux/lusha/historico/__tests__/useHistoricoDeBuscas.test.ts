import { describe, expect, it, beforeEach } from "vitest";
import { HISTORY_FILTERS_KEY, loadPersistedFilters } from "@/components/lux/lusha/historico/useHistoricoDeBuscas";

describe("loadPersistedFilters", () => {
  beforeEach(() => localStorage.clear());

  it("sem nada gravado devolve os filtros vazios", () => {
    expect(loadPersistedFilters()).toEqual({ q: "", status: "all", from: "", to: "" });
  });

  it("devolve o que foi gravado", () => {
    localStorage.setItem(HISTORY_FILTERS_KEY, JSON.stringify({ q: "acme", status: "failed", from: "2026-01-01", to: "2026-01-31" }));
    expect(loadPersistedFilters()).toEqual({ q: "acme", status: "failed", from: "2026-01-01", to: "2026-01-31" });
  });

  it("status desconhecido volta para 'all' e campos de tipo errado viram vazio", () => {
    localStorage.setItem(HISTORY_FILTERS_KEY, JSON.stringify({ q: 42, status: "explodiu", from: null, to: "2026-01-31" }));
    expect(loadPersistedFilters()).toEqual({ q: "", status: "all", from: "", to: "2026-01-31" });
  });

  it("JSON corrompido não quebra a tela", () => {
    localStorage.setItem(HISTORY_FILTERS_KEY, "{isso nao e json");
    expect(loadPersistedFilters()).toEqual({ q: "", status: "all", from: "", to: "" });
  });
});
