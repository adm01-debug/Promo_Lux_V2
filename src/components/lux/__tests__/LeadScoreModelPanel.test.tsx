import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const h = vi.hoisted(() => ({
  treinar: vi.fn(),
  recalcular: vi.fn(),
  estado: {
    modelo: null as null | Record<string, unknown>,
    isLoading: false,
    error: null as null | { message: string },
  },
}));

vi.mock("@/hooks/useLeadScoreModel", () => ({
  FEATURE_LABEL: {
    cargo_decisor: "Cargo decisor (C-level, diretor, head)",
    contato_30d: "Contato nos ultimos 30 dias",
  },
  useLeadScoreModel: () => ({ data: h.estado.modelo, isLoading: h.estado.isLoading, error: h.estado.error }),
  useTrainLeadScoreModel: () => ({ mutate: h.treinar, isPending: false }),
  useRefreshOrgScores: () => ({ mutate: h.recalcular, isPending: false }),
}));

import { LeadScoreModelPanel } from "../settings/LeadScoreModelPanel";

describe("LeadScoreModelPanel", () => {
  beforeEach(() => {
    h.estado.modelo = null;
    h.estado.isLoading = false;
    h.estado.error = null;
    h.treinar.mockClear();
    h.recalcular.mockClear();
  });

  it("explica o minimo de amostra quando nao existe modelo treinado", () => {
    render(<LeadScoreModelPanel />);
    expect(screen.getByText(/Nenhum modelo treinado ainda/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Treinar modelo/i })).toBeInTheDocument();
  });

  it("mostra versao, acuracia e pesos aprendidos do modelo ativo", () => {
    h.estado.modelo = {
      id: "m1",
      organization_id: "org-1",
      versao: "v20261213120000",
      treinado_em: "2026-12-13T12:00:00Z",
      amostra_n: 12,
      positivos: 6,
      negativos: 6,
      acuracia: 0.92,
      pesos: { cargo_decisor: 1.2, contato_30d: -0.4 },
      escala: { min: -0.9, max: 4.5 },
      limiar: 50,
      ativo: true,
    };
    render(<LeadScoreModelPanel />);

    expect(screen.getByText("v20261213120000")).toBeInTheDocument();
    expect(screen.getByText("92%")).toBeInTheDocument();
    expect(screen.getByText("6 / 6")).toBeInTheDocument();
    expect(screen.getByText("Cargo decisor (C-level, diretor, head)")).toBeInTheDocument();
    expect(screen.getByText("+1,2")).toBeInTheDocument();
    expect(screen.getByText("-0,4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Retreinar modelo/i })).toBeInTheDocument();
  });

  it("dispara o treino e o recalculo pelos hooks", () => {
    render(<LeadScoreModelPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Treinar modelo/i }));
    expect(h.treinar).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Recalcular scores/i }));
    expect(h.recalcular).toHaveBeenCalledTimes(1);
  });

  it("avisa a falha de carregamento sem quebrar o painel", () => {
    h.estado.error = { message: "permission denied" };
    render(<LeadScoreModelPanel />);
    expect(screen.getByText(/permission denied/)).toBeInTheDocument();
  });
});
