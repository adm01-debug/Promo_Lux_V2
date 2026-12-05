import { describe, it, expect } from "vitest";
import { aplicaFiltrosServidor } from "@/components/lux/companies/companyListFilters";
import type { CompanyFiltersState } from "@/components/lux/CompanyFilters";

/** Builder falso que so registra a chamada: o tradutor nao executa SQL. */
function builder() {
  const chamadas: string[] = [];
  const encadeavel: Record<string, unknown> = {};
  const registra = (nome: string) => (...args: unknown[]) => {
    chamadas.push(`${nome}(${args.map((a) => JSON.stringify(a)).join(",")})`);
    return encadeavel;
  };
  for (const m of ["or", "in", "is", "eq"]) encadeavel[m] = registra(m);
  return { encadeavel, chamadas };
}

const vazio: CompanyFiltersState = {
  search: "",
  selectedSectors: new Set(),
  selectedLocations: new Set(),
  selectedSources: new Set(),
  selectedStatus: new Set(),
  selectedScores: new Set(),
};

describe("filtro de favoritos (item 52)", () => {
  it("sem a opcao marcada nao filtra por favorito", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(encadeavel, { ...vazio, onlyFavorites: false }, "");
    expect(chamadas.join(" ")).not.toContain("starred");
  });

  it("marcada, exige starred = true", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(encadeavel, { ...vazio, onlyFavorites: true }, "");
    expect(chamadas).toContain('eq("starred",true)');
  });

  it("estado antigo sem a chave continua valido (nao filtra)", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(encadeavel, vazio, "");
    expect(chamadas.join(" ")).not.toContain("starred");
  });
});
