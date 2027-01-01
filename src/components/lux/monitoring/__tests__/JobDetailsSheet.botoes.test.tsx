import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

/**
 * E039 / A-087 — cancelar e "tentar novamente" precisam chegar ao serviço de
 * busca, não só gravar status na tela.
 */

const base = { name: "Coleta Centro SP", organization_id: "org-teste", config: {}, results_count: 0, auto_sync: false, created_at: "2026-12-20T10:00:00.000Z" };

const estado = vi.hoisted(() => ({
  job: {} as Record<string, unknown>,
  inserts: [] as { tabela: string; valores: Record<string, unknown> }[],
  updates: [] as { tabela: string; valores: Record<string, unknown> }[],
}));

const cancelarMock = vi.hoisted(() => vi.fn(() => Promise.resolve()));
const reenfileirarMock = vi.hoisted(() => vi.fn(() => Promise.resolve()));

vi.mock("@/lib/api/gmaps", () => ({
  gmapsApi: {
    cancelJob: cancelarMock,
    retryJob: reenfileirarMock,
    syncResults: vi.fn(),
    geocode: vi.fn(),
  },
}));

vi.mock("@/integrations/supabase/withOrg", () => ({
  getActiveOrgId: async () => "org-teste",
  db: {
    from: (tabela: string) => ({
      select: () => ({
        eq: () => {
          const ordenado = Object.assign(Promise.resolve({ data: [], error: null }), {
            limit: () => Promise.resolve({ data: [], error: null }),
          });
          return {
            single: () => Promise.resolve({ data: estado.job, error: null }),
            maybeSingle: () => Promise.resolve({ data: null, error: null }),
            order: () => ordenado,
          };
        },
      }),
      update: (valores: Record<string, unknown>) => ({
        eq: () => ({
          select: () => {
            estado.updates.push({ tabela, valores });
            return Promise.resolve({ data: [{ id: "job-1" }], error: null });
          },
        }),
      }),
      insert: (valores: Record<string, unknown>) => {
        estado.inserts.push({ tabela, valores });
        return Promise.resolve({ data: null, error: null });
      },
      delete: () => ({ eq: () => ({ select: () => Promise.resolve({ data: [], error: null }) }) }),
    }),
  },
}));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-teste" }),
}));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));
vi.mock("@/hooks/useRealtimeJobDetails", () => ({ useRealtimeJobDetails: () => {} }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    functions: { invoke: vi.fn() },
    auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
  },
}));
vi.mock("@/components/lux/DataError", () => ({ DataError: () => null }));

const { JobDetailsSheet } = await import("../JobDetailsSheet");

const montar = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>
        <JobDetailsSheet jobId="job-1" open onOpenChange={() => {}} />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  cancelarMock.mockClear();
  reenfileirarMock.mockClear();
  estado.inserts = [];
  estado.updates = [];
});

describe("JobDetailsSheet — botões ligados à busca (E039)", () => {
  it("interromper uma busca do Google Maps chama o cancelamento do serviço", async () => {
    estado.job = { ...base, id: "job-1", status: "running", source: "gmaps", external_id: "ext-9" };
    montar();

    const botao = await screen.findByRole("button", { name: /Interromper/ });
    fireEvent.click(botao);

    await waitFor(() => expect(cancelarMock).toHaveBeenCalledWith("job-1"));
    // Não deve marcar o status na mão: quem devolve `cancelled` é o serviço.
    expect(estado.updates).toHaveLength(0);
  });

  it("tentar novamente reenfileira a busca na fila", async () => {
    estado.job = { ...base, id: "job-1", status: "failed", source: "gmaps", external_id: "ext-9" };
    montar();

    const botao = await screen.findByRole("button", { name: /Tentar Novamente \(Geral\)/ });
    fireEvent.click(botao);

    // E038: com `external_id` quem reenfileira e o servidor (limpa o id antigo
    // e revalida o papel); a tela nao mexe na fila nem no job.
    await waitFor(() => expect(reenfileirarMock).toHaveBeenCalledWith("job-1"));
    expect(estado.inserts).toHaveLength(0);
    expect(estado.updates).toHaveLength(0);
  });

  it("sem external_id o reenfileiramento e local, na fila do worker", async () => {
    estado.job = { ...base, id: "job-1", status: "failed", source: "gmaps", external_id: null };
    montar();

    const botao = await screen.findByRole("button", { name: /Tentar Novamente \(Geral\)/ });
    fireEvent.click(botao);

    await waitFor(() => expect(estado.inserts).toHaveLength(1));
    expect(estado.inserts[0].tabela).toBe("scrape_queue");
    expect(estado.inserts[0].valores).toMatchObject({ scrape_job_id: "job-1", source: "gmaps" });
    expect(estado.updates.some((u) => u.tabela === "scrape_jobs" && u.valores.status === "pending")).toBe(true);
    expect(reenfileirarMock).not.toHaveBeenCalled();
  });

  it("fonte sem reenfileiramento não mostra o botão de interromper", async () => {
    estado.job = { ...base, id: "job-1", status: "running", source: "linkedin", external_id: null };
    montar();

    await screen.findByText(/Coleta Centro SP/);
    expect(screen.queryByRole("button", { name: /Interromper/ })).toBeNull();
  });
});
