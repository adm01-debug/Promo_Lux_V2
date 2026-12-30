import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

/**
 * E091 — excluir tarefa pergunta antes e o hook oferece Desfazer.
 *
 * O `useConfirm` é real (ConfirmProvider) para provar que o clique na lixeira
 * abre o diálogo e que a exclusão só acontece depois da confirmação. O
 * `useDealTasks` é mockado: o `onSuccess` do hook recebe a linha lida antes de
 * apagar e monta o aviso "Tarefa removida" com a ação "Desfazer".
 */

const estado = vi.hoisted(() => ({
  deleteTask: vi.fn(),
  toast: vi.fn(),
}));

const tarefa = {
  id: "task-1",
  title: "Ligar para o cliente",
  description: "Confirmar proposta",
  due_at: null,
  remind_at: null,
  completed: false,
  recurrence: "none",
  assigned_to: null,
  snoozed_until: null,
};

vi.mock("@/hooks/useDeals", () => ({
  useDealTasks: () => ({
    data: [tarefa],
    createTask: { mutateAsync: vi.fn(), isPending: false },
    toggleTask: { mutate: vi.fn() },
    deleteTask: { mutate: estado.deleteTask, isPending: false },
    restoreTask: { mutate: vi.fn(), isPending: false },
    snoozeTask: { mutate: vi.fn() },
  }),
}));
vi.mock("@/hooks/use-toast", () => ({ toast: Object.assign(estado.toast, { success: estado.toast }) }));
vi.mock("@/hooks/useOrganizations", () => ({ useOrgMembers: () => ({ data: [] }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "user-1" } }) }));
vi.mock("@/lib/ical", () => ({ baixarIcs: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

const { DealTasksPanel } = await import("../DealTasksPanel");

const renderizar = (ui: ReactNode) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>{ui}</ConfirmProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  estado.deleteTask.mockReset();
  estado.toast.mockReset();
});

describe("excluir tarefa com desfazer (E091)", () => {
  it("pergunta antes e só apaga depois de confirmar", async () => {
    renderizar(<DealTasksPanel dealId="deal-1" />);

    fireEvent.click(screen.getByLabelText("Excluir tarefa: Ligar para o cliente"));
    expect(await screen.findByText(/Excluir esta tarefa\?/)).toBeInTheDocument();
    expect(estado.deleteTask).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(estado.deleteTask).toHaveBeenCalledWith("task-1"));
  });

});
