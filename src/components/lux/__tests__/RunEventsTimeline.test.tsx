import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const limitMock = vi.fn();

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: () => ({
      select: () => ({ eq: () => ({ order: () => ({ limit: limitMock }) }) }),
    }),
  },
}));

const { RunEventsTimeline } = await import("../workflows/RunEventsTimeline");
const { detalhesDoEvento } = await import("@/lib/workflowRunEvents");

const envolver = (filho: ReactNode) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{filho}</QueryClientProvider>;
};

describe("RunEventsTimeline (A-108)", () => {
  beforeEach(() => limitMock.mockReset());

  it("mostra vazio quando o run nao tem evento gravado", async () => {
    limitMock.mockResolvedValue({ data: [], error: null });
    render(envolver(<RunEventsTimeline runId="run-1" ativo />));
    expect(
      await screen.findByText(/Nenhum evento registrado/),
    ).toBeInTheDocument();
  });

  it("distingue falha de consulta de lista vazia", async () => {
    limitMock.mockResolvedValue({ data: null, error: { message: "boom" } });
    render(envolver(<RunEventsTimeline runId="run-1" ativo />));
    expect(
      await screen.findByText(/Não foi possível carregar a linha do tempo/),
    ).toBeInTheDocument();
  });

  it("nao consulta o banco enquanto a linha do tempo esta fechada", () => {
    limitMock.mockResolvedValue({ data: [], error: null });
    render(envolver(<RunEventsTimeline runId="run-1" ativo={false} />));
    expect(limitMock).not.toHaveBeenCalled();
  });

  it("avisa quando o run passa do teto de eventos lidos", async () => {
    limitMock.mockResolvedValue({
      data: Array.from({ length: 200 }, (_, i) => ({
        id: `ev-${i}`,
        event_type: "step_completed",
        step_name: `passo-${i}`,
        payload: {},
        created_at: "2026-12-14T10:00:00.000Z",
      })),
      error: null,
    });
    render(envolver(<RunEventsTimeline runId="run-1" ativo />));
    expect(
      await screen.findByText(/Mostrando os 200 primeiros eventos/),
    ).toBeInTheDocument();
  });

  it("traduz so os campos que o motor grava, sem despejar JSON cru", () => {
    const detalhes = detalhesDoEvento({
      id: "ev-1",
      event_type: "step_failed",
      step_name: "enrich",
      payload: {
        error: "timeout",
        attempt: 3,
        worker_id: "w-9",
        lease_seconds: 60,
      },
      created_at: "2026-12-14T10:00:00.000Z",
    });
    expect(detalhes).toEqual([
      { rotulo: "Erro", valor: "timeout" },
      { rotulo: "Tentativa", valor: "3" },
    ]);
  });
});
