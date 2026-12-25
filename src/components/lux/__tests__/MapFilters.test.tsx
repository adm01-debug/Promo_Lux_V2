import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { mockFramerMotion } from "@/test/mockFramerMotion";

beforeAll(() => {
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
});

vi.mock("framer-motion", () => mockFramerMotion());

import { MapFilters } from "../map/MapFilters";

describe("MapFilters", () => {
  const defaultProps = {
    searchQuery: "",
    onSearchChange: vi.fn(),
    minScore: 0,
    onMinScoreChange: vi.fn(),
    selectedSector: "all",
    onSectorChange: vi.fn(),
    sectors: ["Fintech", "AgTech", "HealthTech"],
    filteredCount: 42,
    radiusKm: 0,
    onRadiusChange: vi.fn(),
    center: { lat: -23.55, lng: -46.63 } as { lat: number; lng: number } | null,
    centroRotulo: null as string | null,
    endereco: "",
    onEnderecoChange: vi.fn(),
    onBuscarEndereco: vi.fn(),
    buscandoEndereco: false,
    onLimparCentro: vi.fn(),
  };

  it("renders search input and filter count", () => {
    render(<MapFilters {...defaultProps} />);
    expect(screen.getByPlaceholderText(/Buscar empresa/i)).toBeInTheDocument();
    expect(screen.getByText("42 resultados")).toBeInTheDocument();
  });

  it("displays IPC score label with current value", () => {
    render(<MapFilters {...defaultProps} minScore={50} />);
    const label = screen.getByText(/IPC Score mínimo/);
    expect(label).toHaveTextContent("50");
  });

  it("calls onSearchChange when typing", () => {
    const onSearchChange = vi.fn();
    render(<MapFilters {...defaultProps} onSearchChange={onSearchChange} />);
    fireEvent.change(screen.getByPlaceholderText(/Buscar empresa/i), { target: { value: "test" } });
    expect(onSearchChange).toHaveBeenCalledWith("test");
  });

  it("oferece o filtro de raio com o valor atual", () => {
    render(<MapFilters {...defaultProps} radiusKm={250} />);
    expect(screen.getByText(/Raio a partir do centro do mapa/)).toBeInTheDocument();
    // O valor aparece no rótulo e na opção selecionada do select.
    expect(screen.getAllByText(/250 km/).length).toBeGreaterThanOrEqual(1);
  });

  it("explica quando o raio não pode ser usado", () => {
    render(<MapFilters {...defaultProps} center={null} />);
    expect(screen.getByText(/o raio fica indisponível/i)).toBeInTheDocument();
  });

  it("explica a referência quando há centro no mapa", () => {
    render(<MapFilters {...defaultProps} />);
    expect(screen.getByText(/primeira empresa do mapa/i)).toBeInTheDocument();
  });

  it("mostra o centro escolhido e permite voltar ao automático", () => {
    const onLimparCentro = vi.fn();
    render(<MapFilters {...defaultProps} centroRotulo="Curitiba" onLimparCentro={onLimparCentro} />);
    expect(screen.getByText("Curitiba")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Voltar ao centro automático/i));
    expect(onLimparCentro).toHaveBeenCalled();
  });

  it("busca o endereço digitado ao enviar", () => {
    const onBuscarEndereco = vi.fn();
    render(<MapFilters {...defaultProps} endereco="Ponta Grossa" onBuscarEndereco={onBuscarEndereco} />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    expect(onBuscarEndereco).toHaveBeenCalled();
  });

  it("renderiza a legenda e conta", () => {
    render(<MapFilters {...defaultProps} />);
    expect(screen.getByText("42 resultados")).toBeInTheDocument();
  });

  it("renders legend items", () => {
    render(<MapFilters {...defaultProps} />);
    expect(screen.getByText("IPC ≥ 70")).toBeInTheDocument();
    expect(screen.getByText("IPC 40–69")).toBeInTheDocument();
  });
});
