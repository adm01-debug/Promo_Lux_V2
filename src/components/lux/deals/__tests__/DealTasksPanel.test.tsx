import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DealTasksPanel } from "../DealTasksPanel";

const estado = vi.hoisted(() => ({
  tarefas: [] as Array<Record<string, unknown>>,
  baixarIcs: vi.fn(),
  invoke: vi.fn(),
  toast: vi.fn(),
  deleteTask: vi.fn(),
  restoreTask: vi.fn(),
  confirmar: vi.fn(async () => false),
}));

vi.mock("@/lib/ical", () => ({ baixarIcs: estado.baixarIcs }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: estado.invoke } },
}));
vi.mock("@/hooks/use-toast", () => ({ toast: estado.toast }));

vi.mock("@/hooks/useDeals", () => ({
  useDealTasks: () => ({
    data: estado.tarefas,
    createTask: { mutateAsync: vi.fn(), isPending: false },
    toggleTask: { mutate: vi.fn() },
    deleteTask: { mutate: estado.deleteTask, isPending: false },
    restoreTask: { mutate: estado.restoreTask, isPending: false },
    snoozeTask: { mutate: vi.fn() },
  }),
}));

vi.mock("@/hooks/useOrganizations", () => ({ useOrgMembers: () => ({ data: [] }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "user-1" } }) }));
vi.mock("@/hooks/confirm-context", () => ({ useConfirm: () => estado.confirmar }));

const tarefaBase = {
  id: "task-1",
  title: "Ligar para o cliente",
  description: "Confirmar proposta",
  due_at: "2026-12-13T11:30:00.000Z",
  remind_at: null,
  completed: false,
  recurrence: "none",
  assigned_to: null,
  snoozed_until: null,
};

beforeEach(() => {
  estado.baixarIcs.mockClear();
  estado.invoke.mockReset();
  estado.toast.mockClear();
  estado.deleteTask.mockClear();
  estado.restoreTask.mockClear();
  estado.confirmar.mockResolvedValue(false);
  estado.tarefas = [];
});

describe("DealTasksPanel", () => {
  it("recusar a confirmacao nao apaga a tarefa", async () => {
    estado.tarefas = [tarefaBase];
    estado.confirmar.mockResolvedValue(false);
    render(<DealTasksPanel dealId="deal-1" />);

    fireEvent.click(screen.getByLabelText("Excluir tarefa: Ligar para o cliente"));
    await waitFor(() => expect(estado.confirmar).toHaveBeenCalled());
    expect(estado.deleteTask).not.toHaveBeenCalled();
  });

  it("oferece adicionar ao calendario a tarefa com vencimento", () => {
    estado.tarefas = [tarefaBase];
    render(<DealTasksPanel dealId="deal-1" />);

    fireEvent.click(screen.getByLabelText("Adicionar ao calendário: Ligar para o cliente"));

    expect(estado.baixarIcs).toHaveBeenCalledTimes(1);
    expect(estado.baixarIcs.mock.calls[0][0]).toMatchObject({
      uid: "deal-task-task-1",
      titulo: "Ligar para o cliente",
      descricao: "Confirmar proposta",
      alarmeMinutosAntes: null,
    });
  });

  it("nao oferece calendario para tarefa concluida", () => {
    estado.tarefas = [{ ...tarefaBase, completed: true }];
    render(<DealTasksPanel dealId="deal-1" />);

    expect(screen.queryByLabelText("Adicionar ao calendário: Ligar para o cliente")).toBeNull();
  });

  it("nao oferece calendario para tarefa sem vencimento", () => {
    estado.tarefas = [{ ...tarefaBase, due_at: null }];
    render(<DealTasksPanel dealId="deal-1" />);

    expect(screen.queryByLabelText("Adicionar ao calendário: Ligar para o cliente")).toBeNull();
  });

  it("converte o lembrete em alarme antes do vencimento", () => {
    estado.tarefas = [{ ...tarefaBase, remind_at: "2026-12-13T10:30:00.000Z" }];
    render(<DealTasksPanel dealId="deal-1" />);

    fireEvent.click(screen.getByLabelText("Adicionar ao calendário: Ligar para o cliente"));

    expect(estado.baixarIcs.mock.calls[0][0]).toMatchObject({ alarmeMinutosAntes: 60 });
  });

  it("sincroniza a tarefa com a agenda e avisa quando da certo", async () => {
    estado.tarefas = [tarefaBase];
    estado.invoke.mockResolvedValue({ data: { ok: true, resultados: [{ contas: [{ empurrou: "ev-1" }] }] }, error: null });
    render(<DealTasksPanel dealId="deal-1" />);

    fireEvent.click(screen.getByLabelText("Sincronizar com a agenda: Ligar para o cliente"));

    await waitFor(() => expect(estado.invoke).toHaveBeenCalledWith("calendar-sync", {
      body: { action: "both", task_id: "task-1" },
    }));
    await waitFor(() => expect(estado.toast).toHaveBeenCalledWith(expect.objectContaining({
      title: "Agenda sincronizada",
    })));
  });

  it("mostra o erro do provedor quando a agenda recusa", async () => {
    estado.tarefas = [tarefaBase];
    estado.invoke.mockResolvedValue({
      data: { ok: true, resultados: [{ contas: [{ erro: "Renovacao de token falhou; reconecte a conta" }] }] },
      error: null,
    });
    render(<DealTasksPanel dealId="deal-1" />);

    fireEvent.click(screen.getByLabelText("Sincronizar com a agenda: Ligar para o cliente"));

    await waitFor(() => expect(estado.toast).toHaveBeenCalledWith(expect.objectContaining({
      title: "Não foi possível sincronizar a agenda",
      description: "Renovacao de token falhou; reconecte a conta",
    })));
  });
});