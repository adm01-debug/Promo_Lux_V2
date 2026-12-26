import { describe, it, expect } from "vitest";
import { aplicaFiltrosServidor } from "@/components/lux/companies/companyListFilters";
import type { CompanyFiltersState } from "@/components/lux/CompanyFilters";
import { semDigitosCnpj } from "@/components/lux/company-filters-utils";

/** Builder falso que só registra a chamada: o tradutor não executa SQL. */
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

describe("semDigitosCnpj (E101 / G02-D8)", () => {
  it("CNPJ nulo, vazio ou curto conta como sem CNPJ", () => {
    expect(semDigitosCnpj(null)).toBe(true);
    expect(semDigitosCnpj(undefined)).toBe(true);
    expect(semDigitosCnpj("")).toBe(true);
    expect(semDigitosCnpj("12.345")).toBe(true);
  });

  it("CNPJ com 14 dígitos conta como preenchido, com ou sem máscara", () => {
    expect(semDigitosCnpj("12345678000195")).toBe(false);
    expect(semDigitosCnpj("12.345.678/0001-95")).toBe(false);
  });
});

describe("filtro 'Sem CNPJ' no servidor (E101)", () => {
  it("desmarcado não filtra por cnpj", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(encadeavel, { ...vazio, onlyWithoutCnpj: false }, "");
    expect(chamadas.join(" ")).not.toContain("cnpj");
  });

  it("marcado devolve só nulo, vazio ou com menos de 14 dígitos", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(encadeavel, { ...vazio, onlyWithoutCnpj: true }, "");
    expect(chamadas).toContain(
      'or("cnpj.is.null,cnpj.eq.,cnpj.not.like.____________")',
    );
  });

  it("estado antigo sem a chave continua válido (não filtra)", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(encadeavel, vazio, "");
    expect(chamadas.join(" ")).not.toContain("cnpj");
  });
});
