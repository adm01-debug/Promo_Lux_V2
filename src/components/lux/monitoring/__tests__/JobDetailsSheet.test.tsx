import type { ReactNode } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

/**
 * A-094 — o botao de lixeira do detalhe da execucao apagava o `scrape_job`
 * (hard delete) num clique so, colado nos icones de imprimir e exportar.
 */

const JOB = {
  id: "job-1",
  name: "Coleta Centro SP",
  status: "completed",
  results_count: 3,
  created_at: "2026-12-20T10:00:00.000Z",
  started_at: "2026-12-20T10:00:00.000Z",
  completed_at: "2026-12-20T10:01:00.000Z",
  organization_id: "org-teste",
  source: "google_maps",
  auto_sync: false,
  config: { depth: 1, keywords: [], radius: 1000 },
};

const deleteMock = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ data: [{ id: "job-1" }], error: null })),
);

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: () => ({
      select: () => ({
        eq: () => {
          const ordenado = Object.assign(
            Promise.resolve({ data: [], error: null }),
            {
              limit: () => Promise.resolve({ data: [], error: null }),
            },
          );
          return {
            single: () => Promise.resolve({ data: JOB, error: null }),
            maybeSingle: () => Promise.resolve({ data: null, error: null }),
            order: () => ordenado,
          };
        },
      }),
      delete: () => ({ eq: () => ({ select: deleteMock }) }),
    }),
  },
}));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-teste" }),
}));
vi.mock("@/hooks/useRealtimeJobDetails", () => ({
  useRealtimeJobDetails: () => {},
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

const { JobDetailsSheet } = await import("../JobDetailsSheet");

const renderizar = (filho: ReactNode) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>{filho}</ConfirmProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  deleteMock.mockClear();
});

describe("JobDetailsSheet — exclusao da execucao (A-094)", () => {
  it("pergunta antes e avisa que a execucao some em definitivo", async () => {
    renderizar(<JobDetailsSheet jobId="job-1" open onOpenChange={() => {}} />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Excluir execução" }),
    );

    expect(
      await screen.findByText(/apagados em definitivo/i),
    ).toBeInTheDocument();
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("cancelar nao apaga a execucao", async () => {
    renderizar(<JobDetailsSheet jobId="job-1" open onOpenChange={() => {}} />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Excluir execução" }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));

    await waitFor(() =>
      expect(screen.queryByText(/apagados em definitivo/i)).toBeNull(),
    );
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("confirmar apaga a execucao", async () => {
    renderizar(<JobDetailsSheet jobId="job-1" open onOpenChange={() => {}} />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Excluir execução" }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Excluir em definitivo" }),
    );

    await waitFor(() => expect(deleteMock).toHaveBeenCalledTimes(1));
  });
});
