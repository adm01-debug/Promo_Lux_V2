import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AcoesDoDiaPanel } from "../AcoesDoDiaPanel";

const estado = vi.hoisted(() => ({ total: 0, isLoading: false }));

vi.mock("@/hooks/useNextBestActions", () => ({
  useNextBestActions: () => ({
    data: Array.from({ length: estado.total }, (_, i) => ({ id: `nba-${i}` })),
    isLoading: estado.isLoading,
  }),
  // O painel real e substituido: aqui so interessa a moldura que o Pipeline monta.
  NextBestActionPanel: () => null,
}));

vi.mock("@/components/lux/settings/NextBestActionPanel", () => ({
  NextBestActionPanel: () => <div>painel de sugestoes</div>,
}));

beforeEach(() => {
  estado.total = 0;
  estado.isLoading = false;
});

describe("AcoesDoDiaPanel", () => {
  it("mostra a contagem de sugestoes fechado", () => {
    estado.total = 3;
    render(<AcoesDoDiaPanel />);
    expect(screen.getByText("3 sugestões")).toBeTruthy();
    expect(screen.queryByText("painel de sugestoes")).toBeNull();
  });

  it("usa singular para uma sugestao", () => {
    estado.total = 1;
    render(<AcoesDoDiaPanel />);
    expect(screen.getByText("1 sugestão")).toBeTruthy();
  });

  it("abre o painel ao clicar", () => {
    estado.total = 2;
    render(<AcoesDoDiaPanel />);
    fireEvent.click(screen.getByText("Próximas melhores ações"));
    expect(screen.getByText("painel de sugestoes")).toBeTruthy();
  });

  it("diz que nada esta pendente quando a fila esta vazia", () => {
    render(<AcoesDoDiaPanel />);
    expect(screen.getByText("nada pendente agora")).toBeTruthy();
  });
});
