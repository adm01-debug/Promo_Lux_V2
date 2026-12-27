import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CompanyFilters, CompanyFiltersState } from "../CompanyFilters";
import { aplicaFiltrosServidor } from "../companies/companyListFilters";
import { temCnpjValido } from "@/lib/companyFacets";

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

describe("E101 — filtro Sem CNPJ (G02-D8)", () => {
  it("14 digitos contam como CNPJ, com ou sem pontuacao", () => {
    expect(temCnpjValido("12345678000195")).toBe(true);
    expect(temCnpjValido("12.345.678/0001-95")).toBe(true);
    expect(temCnpjValido(null)).toBe(false);
    expect(temCnpjValido("")).toBe(false);
    expect(temCnpjValido("123")).toBe(false);
  });

  it("traduz o filtro para o servidor por tamanho do CNPJ", () => {
    const chamadas: string[] = [];
    const cadeia = {
      or: (f: string) => {
        chamadas.push(f);
        return cadeia;
      },
      in: () => cadeia,
      is: () => cadeia,
      eq: () => cadeia,
    };
    aplicaFiltrosServidor(cadeia, vazio({ onlyMissingCnpj: true }), "");
    expect(chamadas).toHaveLength(1);
    // nulo entra, e todo formato com menos de 14 digitos entra
    expect(chamadas[0]).toContain("cnpj.is.null");
    expect(chamadas[0]).toContain("cnpj.like.___________");
    // o formato de 14 digitos crus NAO entra na lista
    expect(chamadas[0].split(",")).not.toContain("cnpj.like.______________");
  });

  it("sem o filtro ligado nao filtra por CNPJ", () => {
    const chamadas: string[] = [];
    const cadeia = {
      or: (f: string) => {
        chamadas.push(f);
        return cadeia;
      },
      in: () => cadeia,
      is: () => cadeia,
      eq: () => cadeia,
    };
    aplicaFiltrosServidor(cadeia, vazio(), "");
    expect(chamadas.join(" ")).not.toContain("cnpj");
  });

  it("mostra a contagem ao lado do filtro e alterna ao clicar", () => {
    const onToggleMissingCnpj = vi.fn();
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
        companies={[{ sector: "Tech", location: "SP, SP", source: "manual", enriched: false, ipcScore: 10, cnpj: null }]}
        onToggleMissingCnpj={onToggleMissingCnpj}
      />,
    );
    const botao = screen.getByRole("button", { name: /Sem CNPJ/i });
    expect(botao).toHaveTextContent("1");
    fireEvent.click(botao);
    expect(onToggleMissingCnpj).toHaveBeenCalledTimes(1);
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