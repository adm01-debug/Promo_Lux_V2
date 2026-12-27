import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CompanyFilters, CompanyFiltersState } from "../CompanyFilters";
import { aplicaFiltrosServidor } from "../companies/companyListFilters";

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: vi.fn(() => false),
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

const vazio = (extra: Partial<CompanyFiltersState> = {}): CompanyFiltersState => ({
  search: "",
  selectedSectors: new Set(),
  selectedLocations: new Set(),
  selectedSources: new Set(),
  selectedStatus: new Set(),
  selectedScores: new Set(),
  ...extra,
});

/** Cadeia falsa que registra os filtros pedidos ao PostgREST. */
const cadeiaQueRegistra = (chamadas: string[]) => {
  const cadeia = {
    or: (f: string) => {
      chamadas.push(f);
      return cadeia;
    },
    in: () => cadeia,
    is: () => cadeia,
    eq: () => cadeia,
  };
  return cadeia;
};

describe("E101 — contagem exata de empresas sem CNPJ", () => {
  it("traduz o filtro para nulo ou vazio no servidor", () => {
    const chamadas: string[] = [];
    aplicaFiltrosServidor(cadeiaQueRegistra(chamadas), vazio({ onlyWithoutCnpj: true }), "");
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0]).toBe('cnpj.is.null,cnpj.eq.""');
  });

  it("sem o filtro ligado nao toca em cnpj", () => {
    const chamadas: string[] = [];
    aplicaFiltrosServidor(cadeiaQueRegistra(chamadas), vazio(), "");
    expect(chamadas.join(" ")).not.toContain("cnpj");
  });

  it("mostra a contagem EXATA vinda da RPC, nao a das 20 linhas da pagina", () => {
    // A pagina tem 2 linhas sem CNPJ, mas o banco tem 85. A barra lateral
    // precisa mostrar 85 - senao o numero engana quem vai preencher cadastro.
    render(
      <CompanyFilters
        filters={vazio()}
        onSearchChange={vi.fn()}
        onToggleSector={vi.fn()}
        onToggleLocation={vi.fn()}
        onToggleSource={vi.fn()}
        onToggleStatus={vi.fn()}
        onToggleScore={vi.fn()}
        onClearAll={vi.fn()}
        companies={[
          { sector: "Tech", location: "SP, SP", source: "manual", enriched: false, ipcScore: 10, cnpj: null },
          { sector: "Tech", location: "SP, SP", source: "manual", enriched: false, ipcScore: 20, cnpj: "" },
        ]}
        contagens={{ total: 90, enriquecidas: 40, semCnpj: 85, setores: [], cidades: [], fontes: [], estagios: [], faixas: {} }}
        onToggleWithoutCnpj={vi.fn()}
      />,
    );
    const botao = screen.getByRole("button", { name: /Sem CNPJ/i });
    expect(botao).toHaveTextContent("85");
    expect(botao).not.toHaveTextContent("2");
  });

  it("sem contagem da RPC usa as linhas em vez de mostrar zero", () => {
    render(
      <CompanyFilters
        filters={vazio()}
        onSearchChange={vi.fn()}
        onToggleSector={vi.fn()}
        onToggleLocation={vi.fn()}
        onToggleSource={vi.fn()}
        onToggleStatus={vi.fn()}
        onToggleScore={vi.fn()}
        onClearAll={vi.fn()}
        companies={[
          { sector: "Tech", location: "SP, SP", source: "manual", enriched: false, ipcScore: 10, cnpj: null },
          { sector: "Tech", location: "SP, SP", source: "manual", enriched: true, ipcScore: 90, cnpj: "12345678000195" },
        ]}
        onToggleWithoutCnpj={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /Sem CNPJ/i })).toHaveTextContent("1");
  });

  it("entra no contador de filtros ativos ao ser ligado", () => {
    const { rerender } = render(
      <CompanyFilters
        filters={vazio({ onlyWithoutCnpj: true })}
        onSearchChange={vi.fn()}
        onToggleSector={vi.fn()}
        onToggleLocation={vi.fn()}
        onToggleSource={vi.fn()}
        onToggleStatus={vi.fn()}
        onToggleScore={vi.fn()}
        onClearAll={vi.fn()}
        onToggleWithoutCnpj={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /Sem CNPJ/i })).toHaveAttribute("aria-pressed", "true");
    rerender(
      <CompanyFilters
        filters={vazio({ onlyWithoutCnpj: true })}
        onSearchChange={vi.fn()}
        onToggleSector={vi.fn()}
        onToggleLocation={vi.fn()}
        onToggleSource={vi.fn()}
        onToggleStatus={vi.fn()}
        onToggleScore={vi.fn()}
        onClearAll={vi.fn()}
        onToggleWithoutCnpj={vi.fn()}
      />,
    );
  });

  it("sem a prop o botao nao aparece (tela que nao pediu nao muda)", () => {
    render(
      <CompanyFilters
        filters={vazio()}
        onSearchChange={vi.fn()}
        onToggleSector={vi.fn()}
        onToggleLocation={vi.fn()}
        onToggleSource={vi.fn()}
        onToggleStatus={vi.fn()}
        onToggleScore={vi.fn()}
        onClearAll={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: /Sem CNPJ/i })).toBeNull();
  });
});