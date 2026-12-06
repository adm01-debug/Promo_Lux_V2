import { describe, it, expect } from "vitest";
import { aplicaFiltrosServidor } from "@/components/lux/companies/companyListFilters";
import type { CompanyFiltersState } from "@/components/lux/CompanyFilters";
import {
  lifecycleLabel,
  LIFECYCLE_STAGES,
} from "@/components/lux/company-filters-utils";

/** Builder falso que so registra a chamada: o tradutor nao executa SQL. */
function builder() {
  const chamadas: string[] = [];
  const encadeavel: Record<string, unknown> = {};
  const registra =
    (nome: string) =>
    (...args: unknown[]) => {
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

describe("filtro de ciclo de vida (item 29)", () => {
  it("sem estagio marcado nao filtra", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(encadeavel, vazio, "");
    expect(chamadas.join(" ")).not.toContain("lifecycle_stage");
  });

  it("estagio especifico vira igualdade", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(
      encadeavel,
      { ...vazio, selectedStages: new Set(["sql"]) },
      "",
    );
    expect(chamadas).toContain('or("lifecycle_stage.eq.\\"sql\\"")');
  });

  it("marcar lead inclui a empresa sem estagio gravado", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(
      encadeavel,
      { ...vazio, selectedStages: new Set(["lead"]) },
      "",
    );
    const filtro = chamadas.find((c) => c.includes("lifecycle_stage")) ?? "";
    expect(filtro).toContain("lifecycle_stage.is.null");
    expect(filtro).not.toContain("eq");
  });

  it("varios estagios viram alternativas", () => {
    const { encadeavel, chamadas } = builder();
    aplicaFiltrosServidor(
      encadeavel,
      { ...vazio, selectedStages: new Set(["mql", "cliente"]) },
      "",
    );
    const filtro = chamadas.find((c) => c.includes("lifecycle_stage")) ?? "";
    expect(filtro).toContain("mql");
    expect(filtro).toContain("cliente");
  });
});

describe("rotulos de ciclo de vida (item 29)", () => {
  it("cobre os seis estagios do CHECK do banco", () => {
    expect(LIFECYCLE_STAGES.map((s) => s.value)).toEqual([
      "lead",
      "mql",
      "sql",
      "oportunidade",
      "cliente",
      "churn",
    ]);
  });

  it("valor ausente ou desconhecido aparece como Lead", () => {
    expect(lifecycleLabel(null)).toBe("Lead");
    expect(lifecycleLabel("inexistente")).toBe("Lead");
    expect(lifecycleLabel("oportunidade")).toBe("Oportunidade");
  });
});
