import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const RUNS = [
  {
    id: "run-1",
    status: "completed",
    started_at: "2026-12-14T10:00:00.000Z",
    completed_at: "2026-12-14T10:00:45.000Z",
    waiting_until: null,
    results: { enrich: { companies_imported: 120 }, ipc_score: { companies_scored: 118 }, summary: { qualified: 42 } },
  },
  {
    id: "run-2",
    status: "failed",
    started_at: "2026-12-13T09:00:00.000Z",
    completed_at: "2026-12-13T09:00:10.000Z",
    waiting_until: null,
    results: null,
  },
];

const EVENTOS = [
  {
    id: "ev-1",
    event_type: "run_claimed",
    step_name: null,
    payload: { worker_id: "w-1", attempt: 1 },
    created_at: "2026-12-14T10:00:00.000Z",
  },
  {
    id: "ev-2",
    event_type: "step_failed",
    step_name: "enrich",
    payload: { error: "timeout no provedor", attempt: 2 },
    created_at: "2026-12-14T10:00:30.000Z",
  },
];

const limitMock = vi.fn(() => Promise.resolve({ data: RUNS, error: null }));
const limitEventosMock = vi.fn(() => Promise.resolve({ data: EVENTOS, error: null }));

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: (tabela: string) => ({
      select: () => ({
        eq: () => ({
          order: () => ({ limit: tabela === "workflow_run_events" ? limitEventosMock : limitMock }),
        }),
      }),
    }),
  },
}));
vi.mock("@/contexts/demo-context", () => ({ useDemo: () => ({ isDemoMode: false }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-teste" }),
}));

const { RunHistoryDrawer } = await import("../workflows/RunHistoryDrawer");

const envolver = (filho: ReactNode) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{filho}</QueryClientProvider>;
};

describe("RunHistoryDrawer (gap F11)", () => {
  it("lista todas as execucoes, nao so a ultima", async () => {
    render(envolver(
      <RunHistoryDrawer workflowId="wf-1" workflowName="Maps → IPC" open onOpenChange={() => {}} />,
    ));

    expect(await screen.findByText("Concluído")).toBeInTheDocument();
    expect(screen.getByText("Falhou")).toBeInTheDocument();
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(await screen.findByText(/45s/)).toBeInTheDocument();
  });

  it("abre a linha do tempo do run com os eventos gravados pelo motor (A-108)", async () => {
    render(envolver(
      <RunHistoryDrawer workflowId="wf-1" workflowName="Maps → IPC" open onOpenChange={() => {}} />,
    ));

    const botoes = await screen.findAllByRole("button", { name: /Linha do tempo/ });
    expect(limitEventosMock).not.toHaveBeenCalled();
    fireEvent.click(botoes[0]);

    expect(await screen.findByText("Execução assumida")).toBeInTheDocument();
    expect(screen.getByText("Passo falhou")).toBeInTheDocument();
    expect(screen.getByText("enrich")).toBeInTheDocument();
    expect(screen.getByText("timeout no provedor")).toBeInTheDocument();
    expect(limitEventosMock).toHaveBeenCalled();
  });

  it("entrega o id do run escolhido para ver os detalhes", async () => {
    const onViewRun = vi.fn();
    render(envolver(
      <RunHistoryDrawer workflowId="wf-1" workflowName="Maps → IPC" open onOpenChange={() => {}} onViewRun={onViewRun} />,
    ));

    const botoes = await screen.findAllByRole("button", { name: /Ver detalhes/ });
    fireEvent.click(botoes[1]);

    await waitFor(() => expect(onViewRun).toHaveBeenCalledWith("run-2"));
  });
});