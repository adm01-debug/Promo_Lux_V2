import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

/**
 * A-094 / E091 — ação destrutiva pergunta antes, nas telas restantes.
 *
 * Cada bloco clica no botão de excluir, cancela (nada acontece) e confirma
 * (a mutação roda). O dublê de `useConfirmarAcao` NÃO é usado: o diálogo real
 * do `ConfirmProvider` aparece, que é o que a pessoa vê.
 */

const removeRelatorio = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/useScheduledReports", () => ({
  useScheduledReports: () => ({
    data: [
      {
        id: "r1",
        name: "Resumo semanal",
        metric: "conversion",
        frequency: "weekly",
        day_of_week: 1,
        day_of_month: null,
        hour_utc: 9,
        recipients: ["a@b.com"],
        active: true,
        last_sent_at: null,
        created_at: "2026-12-01T00:00:00Z",
      },
    ],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    runs: [],
    create: { mutate: vi.fn(), isPending: false },
    update: { mutate: vi.fn(), isPending: false },
    toggleActive: { mutate: vi.fn() },
    remove: { mutate: removeRelatorio, isPending: false },
    sendNow: { mutate: vi.fn(), isPending: false, variables: undefined },
  }),
}));

const excluirTime = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: () => ({
      select: () => ({
        eq: () => ({ order: () => Promise.resolve({ data: [], error: null }) }),
      }),
    }),
  },
}));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

const { ScheduledReportsTab } =
  await import("../analytics/ScheduledReportsTab");

const renderizar = (ui: ReactNode) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>{ui}</ConfirmProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  removeRelatorio.mockReset();
  excluirTime.mockReset();
});

describe("confirmação em ação destrutiva — telas restantes (E091)", () => {
  it("excluir relatório agendado: cancela sem apagar e nomeia o relatório", async () => {
    renderizar(<ScheduledReportsTab />);

    fireEvent.click(screen.getByRole("button", { name: "Excluir relatório" }));
    expect(
      await screen.findByText(/Resumo semanal" e o histórico de envios somem/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(removeRelatorio).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Excluir relatório" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Excluir relatório" }),
    );
    await waitFor(() => expect(removeRelatorio).toHaveBeenCalledWith("r1"));
  });
});
