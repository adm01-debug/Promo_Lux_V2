import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HistoricoBuscasLusha, type HistoricoBuscasLushaProps } from "../HistoricoBuscasLusha";

const entradas = [
  {
    id: "h1",
    domain: "natura.com.br",
    linkedin: null,
    status: "done" as const,
    total: 3,
    durationMs: 1200,
    finishedAt: new Date().toISOString(),
    message: null,
  },
  {
    id: "h2",
    domain: "avon.com.br",
    linkedin: null,
    status: "failed" as const,
    total: 0,
    durationMs: null,
    finishedAt: new Date().toISOString(),
    message: "erro",
  },
];

function props(patch: Partial<HistoricoBuscasLushaProps> = {}): HistoricoBuscasLushaProps {
  return {
    historico: entradas as never,
    historicoFiltrado: entradas as never,
    filtros: { q: "", status: "all", from: "", to: "" },
    setFiltros: vi.fn(),
    avgDurationByDomain: new Map(),
    autoRetryQueue: [],
    highlightedHistoryId: null,
    onExcluir: vi.fn(),
    onRetomar: vi.fn(),
    reprocessarDesabilitado: false,
    autoRetryHabilitado: false,
    setAutoRetry: vi.fn(),
    onLimparHistorico: vi.fn(),
    notificacoesNavegadorPendentes: false,
    onAtivarNotificacoes: vi.fn(),
    onAbrirPreferencias: vi.fn(),
    onExportarCsv: vi.fn(),
    ...patch,
  };
}

describe("HistoricoBuscasLusha (E109)", () => {
  it("nao renderiza nada quando o historico esta vazio", () => {
    const { container } = render(
      <HistoricoBuscasLusha {...props({ historico: [], historicoFiltrado: [] })} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("mostra as entradas e a contagem filtrada", () => {
    render(<HistoricoBuscasLusha {...props()} />);
    expect(screen.getByText("natura.com.br")).toBeTruthy();
    expect(screen.getByText("avon.com.br")).toBeTruthy();
    expect(screen.getByText("(2/2)")).toBeTruthy();
  });

  it("Retomar entrega a entrada ao pai sem reprocessar", () => {
    const onRetomar = vi.fn();
    render(<HistoricoBuscasLusha {...props({ onRetomar })} />);
    fireEvent.click(screen.getAllByText("Retomar")[0]);
    expect(onRetomar).toHaveBeenCalledWith(entradas[0], false);
  });

  it("filtro de texto avisa o pai", () => {
    const setFiltros = vi.fn();
    render(<HistoricoBuscasLusha {...props({ setFiltros })} />);
    fireEvent.change(screen.getByPlaceholderText(/Buscar por domínio ou LinkedIn/), {
      target: { value: "natura" },
    });
    expect(setFiltros).toHaveBeenCalledWith({ q: "natura" });
  });
});