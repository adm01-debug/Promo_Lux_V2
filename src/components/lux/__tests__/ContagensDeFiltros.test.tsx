import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CompanyFilters, type CompanyFiltersState } from "../CompanyFilters";
import { LifecycleFunnel } from "../companies/LifecycleFunnel";
import { contagensDeLinhas, lerContagens } from "@/lib/companyFacets";

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: vi.fn(() => false) }));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

const filtrosVazios: CompanyFiltersState = {
  search: "",
  selectedSectors: new Set(),
  selectedLocations: new Set(),
  selectedSources: new Set(),
  selectedStatus: new Set(),
  selectedScores: new Set(),
};

/** Texto da linha da faceta (rótulo + contagem), que o mock do framer-motion renderiza como div. */
const linhaDaFaceta = (rotulo: string) =>
  screen.getByText(rotulo).parentElement?.parentElement?.textContent ?? "";

const propsBase = {
  filters: filtrosVazios,
  onSearchChange: vi.fn(),
  onToggleSector: vi.fn(),
  onToggleLocation: vi.fn(),
  onToggleSource: vi.fn(),
  onToggleStatus: vi.fn(),
  onToggleScore: vi.fn(),
  onClearAll: vi.fn(),
};

/** Resposta da RPC `company_facet_counts` para uma base maior que a amostra antiga. */
const respostaDaRpc = {
  total: 12345,
  enriquecidas: 4321,
  setores: [{ valor: "Tecnologia", total: 8000 }],
  cidades: [{ valor: "São Paulo", total: 7000 }],
  fontes: [{ valor: "gmaps", total: 9000 }],
  estagios: [
    { valor: "lead", total: 10000 },
    { valor: "cliente", total: 2345 },
  ],
  faixas: { "90+": 1000, "75-89": 2000, "60-74": 3000, "<60": 6345 },
};

describe("A-106 — contagens dos filtros vêm do banco", () => {
  it("lerContagens converte o jsonb da RPC e tolera chave faltando", () => {
    const lidas = lerContagens(respostaDaRpc);
    expect(lidas.total).toBe(12345);
    expect(lidas.enriquecidas).toBe(4321);
    expect(lidas.setores).toEqual([{ valor: "Tecnologia", total: 8000 }]);
    expect(lidas.faixas["<60"]).toBe(6345);

    const vazias = lerContagens({ total: 7 });
    expect(vazias.total).toBe(7);
    expect(vazias.setores).toEqual([]);
    expect(vazias.faixas["90+"]).toBeUndefined();
  });

  it("painel de filtros mostra a contagem do banco, sem depender das linhas carregadas", () => {
    render(
      <CompanyFilters
        {...propsBase}
        companies={[]}
        contagens={lerContagens(respostaDaRpc)}
      />,
    );

    expect(linhaDaFaceta("Tecnologia")).toContain("8000");
    expect(linhaDaFaceta("São Paulo")).toContain("7000");
    expect(linhaDaFaceta("gmaps")).toContain("9000");
    expect(linhaDaFaceta("Enriquecido")).toContain("4321");
    expect(linhaDaFaceta("Pendente")).toContain("8024");
    expect(linhaDaFaceta("<60 Baixo")).toContain("6345");
  });

  it("funil usa a contagem por estágio do banco", () => {
    render(<LifecycleFunnel contagens={respostaDaRpc.estagios} />);
    expect(
      screen.getByText("12345 empresa(s) — clique no estágio para filtrar"),
    ).toBeInTheDocument();
  });

  it("modo demonstração conta em memória no mesmo formato", () => {
    const contagens = contagensDeLinhas([
      {
        sector: "Tecnologia",
        location: "São Paulo, SP",
        source: "gmaps",
        enriched: true,
        ipcScore: 95,
      },
      {
        sector: "Tecnologia",
        location: "Campinas, SP",
        source: "manual",
        enriched: false,
        ipcScore: 40,
        lifecycleStage: "cliente",
      },
    ]);
    expect(contagens.total).toBe(2);
    expect(contagens.enriquecidas).toBe(1);
    expect(contagens.setores).toEqual([{ valor: "Tecnologia", total: 2 }]);
    expect(contagens.cidades.map((c) => c.valor).sort()).toEqual([
      "Campinas",
      "São Paulo",
    ]);
    expect(contagens.faixas["90+"]).toBe(1);
    expect(contagens.faixas["<60"]).toBe(1);
    expect(contagens.estagios).toEqual([
      { valor: "cliente", total: 1 },
      { valor: "lead", total: 1 },
    ]);
  });
});
