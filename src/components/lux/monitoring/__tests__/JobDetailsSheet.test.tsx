import type { ReactNode } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

/**
 * A-094 — o botao de lixeira do detalhe da execucao apagava o `scrape_job`
 * (hard delete) num clique so, colado nos icones de imprimir e exportar.
 *
 * E039 (A-087) — cancelar agora interrompe a busca no provedor e "tentar de
 * novo" reenfileira em `scrape_queue`; antes os dois so gravavam `status`.
 */

const JOB_BASE = {
  name: "Coleta Centro SP",
  results_count: 3,
  created_at: "2026-12-20T10:00:00.000Z",
  started_at: "2026-12-20T10:00:00.000Z",
  completed_at: "2026-12-20T10:01:00.000Z",
  organization_id: "org-teste",
  auto_sync: false,
  config: { depth: 1, keywords: [], radius: 1000 },
};

/** Job sem chamada remota e sem worker: e o formato antigo de job do banco. */
const JOB_LEGADO = {
  ...JOB_BASE,
  id: "job-1",
  name: "Coleta Centro SP",
  status: "completed",
  source: "google_maps",
};

/** Job de mapas rodando: unico que tem cancelamento remoto e reenfileiramento. */
const JOB_GPS_RODANDO = {
  ...JOB_BASE,
  id: "job-gps",
  status: "running",
  source: "gmaps",
  external_id: "ext-123",
};

/** Job de mapas que falhou: mostra "Tentar Novamente". */
const JOB_GPS_FALHOU = { ...JOB_GPS_RODANDO, status: "failed" };

let jobAtual: Record<string, unknown> = JOB_LEGADO as unknown as Record<
  string,
  unknown
>;

const deleteMock = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ data: [{ id: "job-1" }], error: null })),
);
const insertMock = vi.hoisted(() =>
  vi.fn((_item: Record<string, unknown>) =>
    Promise.resolve({ data: null, error: null }),
  ),
);
const updateMock = vi.hoisted(() =>
  vi.fn(() => ({
    eq: () => ({
      select: () => Promise.resolve({ data: [{ id: "job-gps" }], error: null }),
    }),
  })),
);
const cancelJobMock = vi.hoisted(() => vi.fn(() => Promise.resolve()));
const retryJobMock = vi.hoisted(() => vi.fn(() => Promise.resolve()));
const invokeMock = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ data: null, error: null })),
);

vi.mock("@/lib/api/gmaps", () => ({
  gmapsApi: { cancelJob: cancelJobMock, retryJob: retryJobMock },
}));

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
            single: () => Promise.resolve({ data: jobAtual, error: null }),
            maybeSingle: () => Promise.resolve({ data: null, error: null }),
            order: () => ordenado,
          };
        },
      }),
      insert: insertMock,
      update: updateMock,
      delete: () => ({ eq: () => ({ select: deleteMock }) }),
    }),
  },
  getActiveOrgId: () => Promise.resolve("org-teste"),
}));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-teste" }),
}));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "user-teste" } }),
}));
vi.mock("@/hooks/useRealtimeJobDetails", () => ({
  useRealtimeJobDetails: () => {},
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: invokeMock } },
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
  insertMock.mockClear();
  updateMock.mockClear();
  cancelJobMock.mockClear();
  retryJobMock.mockClear();
  invokeMock.mockClear();
  jobAtual = JOB_LEGADO;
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

describe("JobDetailsSheet — cancelar e tentar de novo (E039 / A-087)", () => {
  it("interromper uma busca de mapas chama o cancelamento no provedor", async () => {
    jobAtual = JOB_GPS_RODANDO;
    renderizar(
      <JobDetailsSheet jobId="job-gps" open onOpenChange={() => {}} />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: /Interromper/i }),
    );

    await waitFor(() => expect(cancelJobMock).toHaveBeenCalledWith("job-gps"));
    // A busca remota e a fonte da verdade: sem ela o status local mentiria.
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("tentar de novo com external_id pede o reenfileiramento ao servidor", async () => {
    jobAtual = JOB_GPS_FALHOU;
    renderizar(
      <JobDetailsSheet jobId="job-gps" open onOpenChange={() => {}} />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: /Tentar Novamente \(Geral\)/ }),
    );

    // E038: quem reenfileira e o servidor; a tela nao escreve na fila nem no job.
    await waitFor(() => expect(retryJobMock).toHaveBeenCalledWith("job-gps"));
    expect(insertMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("tentar de novo sem external_id cria item na fila que o worker consome", async () => {
    jobAtual = { ...JOB_GPS_FALHOU, external_id: null };
    renderizar(
      <JobDetailsSheet jobId="job-gps" open onOpenChange={() => {}} />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: /Tentar Novamente/i }),
    );

    await waitFor(() => expect(insertMock).toHaveBeenCalledTimes(1));
    const item = insertMock.mock.calls[0][0] as Record<string, unknown>;
    expect(item).toMatchObject({
      scrape_job_id: "job-gps",
      source: "gmaps",
      status: "queued",
      organization_id: "org-teste",
      user_id: "user-teste",
    });
    // `claim_scrape_tasks` so pega `next_run_at <= now()`.
    expect(new Date(item.next_run_at as string).getTime()).toBeLessThanOrEqual(
      Date.now(),
    );
    await waitFor(() => expect(invokeMock).toHaveBeenCalled());
  });

  it("fonte sem reenfileiramento nao mostra Tentar Novamente", async () => {
    jobAtual = { ...JOB_LEGADO, status: "failed" };
    renderizar(<JobDetailsSheet jobId="job-1" open onOpenChange={() => {}} />);

    await screen.findByText("Coleta Centro SP");
    expect(
      screen.queryByRole("button", { name: /Tentar Novamente/i }),
    ).toBeNull();
  });
});
